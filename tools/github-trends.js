#!/usr/bin/env node
// github-trends.js — NexusForge tool implementation
// Fetches trending repos from GitHub search API

import { readFileSync } from 'fs';

const input = JSON.parse(readFileSync('/dev/stdin', 'utf8'));
const { language, timeframe = 'weekly', query } = input;

// Calculate date range based on timeframe
const daysMap = { daily: 1, weekly: 7, monthly: 30 };
const days = daysMap[timeframe] || 7;
const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000)
  .toISOString()
  .split('T')[0];

// Build GitHub search query
let searchQuery = `created:>${since} stars:>10`;
if (language) searchQuery += ` language:${language}`;
if (query) searchQuery += ` ${query} in:name,description`;

const url = `https://api.github.com/search/repositories?q=${encodeURIComponent(searchQuery)}&sort=stars&order=desc&per_page=10`;

try {
  const response = await fetch(url, {
    headers: {
      'Accept': 'application/vnd.github.v3+json',
      'User-Agent': 'NexusForge-Agent/1.0.0',
    },
  });

  if (!response.ok) {
    console.log(JSON.stringify({
      repos: [],
      count: 0,
      query_used: searchQuery,
      error: `GitHub API error: ${response.status}`,
    }));
    process.exit(0);
  }

  const data = await response.json();

  const repos = (data.items || []).map(repo => ({
    name: repo.full_name,
    description: repo.description || '',
    stars: repo.stargazers_count,
    language: repo.language || 'Unknown',
    url: repo.html_url,
  }));

  console.log(JSON.stringify({
    repos,
    count: repos.length,
    query_used: searchQuery,
  }));
} catch (err) {
  console.log(JSON.stringify({
    repos: [],
    count: 0,
    query_used: searchQuery,
    error: err.message,
  }));
}
