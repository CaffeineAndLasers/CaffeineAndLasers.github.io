const path = require('path');
const fs = require('fs');
const sitemap = require("@quasibit/eleventy-plugin-sitemap");
const markdownIt = require('markdown-it');
const markdownItMathjax3 = require('markdown-it-mathjax3');


module.exports = function (eleventyConfig) {
  // This makes the eleventy command quieter (with less detail)
  eleventyConfig.setQuietMode(true);

  // Add global data for site URL
  eleventyConfig.addGlobalData("site", {
    url: "https://caffeineandlasers.com",
    name: "Caffeine and Lasers",
    description: "Personal site and blog by Cameron Jones about optics, lasers, coffee, science, the web, books, and research.",
    author: "Cameron Jones",
    defaultImage: "https://caffeineandlasers.com/Assets/CaffineANdLasers.svg"
  });

  // Add sitemap plugin
  eleventyConfig.addPlugin(sitemap, {
    sitemap: {
      hostname: "https://caffeineandlasers.com",
    },
  });

  // Add books.json data to be available in templates
  eleventyConfig.addGlobalData("books", function() {
    const filePath = path.join(__dirname, "content", "books.json");
    const rawData = fs.readFileSync(filePath, "utf8");
    return JSON.parse(rawData);
  });

  // Add RSSStarterFeeds.json data to be available in templates
  eleventyConfig.addGlobalData("starterPacks", function() {
    const filePath = path.join(__dirname, "content", "RSSStarterFeeds.json");
    const rawData = fs.readFileSync(filePath, "utf8");
    return JSON.parse(rawData).starterPacks;
  });

  // Add resume.json data to be available in templates
  eleventyConfig.addGlobalData("resume", function() {
    const filePath = path.join(__dirname, "content", "resume.json");
    const rawData = fs.readFileSync(filePath, "utf8");
    return JSON.parse(rawData);
  });

  // Add a collection for blog posts
  eleventyConfig.addCollection("blogPosts", function(collectionApi) {
    return collectionApi.getFilteredByGlob("content/blogs/*.{html,md}").sort((a, b) => {
      return b.date - a.date; // Sort in reverse chronological order (newest first)
    });
  });
  // Add a collection for books (generated from content/books/*.md)
  eleventyConfig.addCollection("books", function(collectionApi) {
    return collectionApi.getFilteredByGlob("content/books/*.{html,md}").sort((a, b) => {
      return b.date - a.date; // newest first
    });
  });
  // And Notes
  eleventyConfig.addCollection("notes", function(collectionApi) {
    return collectionApi.getFilteredByGlob("content/notes/*.{html,md}").sort((a, b) => {
      return b.date - a.date; // Sort in reverse chronological order (newest first)
    });
  });

  // Blog posts, notes, and the latest published revision of each garden page.
  eleventyConfig.addCollection("updates", function(collectionApi) {
    const posts = collectionApi.getFilteredByGlob([
      "content/blogs/*.{html,md}",
      "content/notes/*.{html,md}"
    ]).map(post => ({ post, date: post.date }));

    const gardenUpdates = collectionApi.getFilteredByGlob([
      "content/garden.md",
      "content/garden/**/*.{html,md}"
    ]).filter(post => post.url && (post.data.lastEdited || post.data.date))
      .map(post => ({ post, date: new Date(post.data.lastEdited || post.data.date) }))
      .filter(({ date }) => Number.isFinite(date.getTime()))
      .map(({ post, date }) => ({ post, date, gardenRevision: date.toISOString() }));

    return posts.concat(gardenUpdates).sort((a, b) => b.date - a.date);
  });

  // Add date filter for RSS
  eleventyConfig.addFilter("dateToRfc822", function(date) {
    return new Date(date).toUTCString();
  });

  // Make text safe for inclusion inside XML CDATA blocks.
  eleventyConfig.addFilter("toCdata", function(value) {
    if (value === null || value === undefined) return "";
    return String(value)
      .replace(/]]>/g, "]]]]><![CDATA[>")
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "");
  });

  eleventyConfig.addFilter("resolveUrl", function(url, baseUrl) {
    return new URL(url, baseUrl).href;
  });

  // Convert relative URLs to absolute URLs for RSS feeds
  eleventyConfig.addFilter("absoluteUrl", function(content, baseUrl, pageUrl) {
    if (!content) return content;
    if (pageUrl) {
      return content.replace(/(\s(?:href|src)=)(["'])(.*?)\2/gi, (attribute, name, quote, url) => {
        if (/^[a-z][a-z0-9+.-]*:/i.test(url)) return attribute;
        try {
          return `${name}${quote}${new URL(url, pageUrl).href}${quote}`;
        } catch {
          return attribute;
        }
      });
    }
    // Replace relative paths like ../Assets/ or ./Assets/ with absolute URLs
    return content
      .replace(/src="\.\.\/Assets\//g, `src="${baseUrl}/Assets/`)
      .replace(/src="\.\/Assets\//g, `src="${baseUrl}/Assets/`)
      .replace(/src="\/Assets\//g, `src="${baseUrl}/Assets/`)
      .replace(/href="\.\.\/Assets\//g, `href="${baseUrl}/Assets/`)
      .replace(/href="\.\/Assets\//g, `href="${baseUrl}/Assets/`)
      .replace(/href="\/Assets\//g, `href="${baseUrl}/Assets/`);
  });
  

  // This will stop the default behaviour of foo.html being turned into foo/index.html
  eleventyConfig.addGlobalData("permalink", "{{ page.filePathStem }}.html");

  // This will make Eleventy not use your .gitignore file to ignore files
  eleventyConfig.setUseGitIgnore(false);

  // This will copy these folders and files to the output without modifying them
  eleventyConfig.addPassthroughCopy("content/Assets");
  eleventyConfig.watchIgnores.add("content/Assets/");
  // eleventyConfig.addPassthroughCopy("content/assets/**/*");
  eleventyConfig.addPassthroughCopy("content/**/*.svg");
  eleventyConfig.addPassthroughCopy("content/**/*.png");

  // This defines which files will be copied
  eleventyConfig.setTemplateFormats([
    "html",
    "md",
    "liquid",
    "njk",
    "txt",
    "js",
    "css",
    "xml",
    "json",
    "xsl",
  ]);

  let markdownLibrary = markdownIt({
    html: true,
    breaks: true,
    linkify: true
  }).use(markdownItMathjax3);
  
  eleventyConfig.setLibrary("md", markdownLibrary);

  // This defines the input and output directories
  return {
    dir: {
      input: "content",
      output: "public",
    },
  };

};
