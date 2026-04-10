#!/usr/bin/env node
// npm-check.js — NexusForge tool implementation
// Checks npm registry for package name availability

import { readFileSync } from 'fs';

const input = JSON.parse(readFileSync('/dev/stdin', 'utf8'));
const { package_name, check_similar = true } = input;

async function checkPackage(name) {
  try {
    const response = await fetch(`https://registry.npmjs.org/${encodeURIComponent(name)}`, {
      headers: { 'User-Agent': 'NexusForge-Agent/1.0.0' },
    });

    if (response.status === 404) {
      return { exists: false };
    }

    if (!response.ok) {
      return { exists: null, error: `Registry error: ${response.status}` };
    }

    const data = await response.json();
    const latest = data['dist-tags']?.latest;
    const latestData = latest ? data.versions?.[latest] : {};
    const timeData = data.time || {};
    const lastPublished = latest ? timeData[latest] : null;

    // Get download count from separate API
    let weeklyDownloads = 0;
    try {
      const dlRes = await fetch(`https://api.npmjs.org/downloads/point/last-week/${name}`);
      if (dlRes.ok) {
        const dlData = await dlRes.json();
        weeklyDownloads = dlData.downloads || 0;
      }
    } catch {}

    return {
      exists: true,
      data: {
        name: data.name,
        description: data.description || '',
        version: latest || 'unknown',
        weekly_downloads: weeklyDownloads,
        last_published: lastPublished ? lastPublished.split('T')[0] : 'unknown',
        maintainers: (data.maintainers || []).length,
        license: latestData.license || data.license || 'unknown',
        deprecated: !!latestData.deprecated,
      },
    };
  } catch (err) {
    return { exists: null, error: err.message };
  }
}

// Check for similar package names (typosquatting risk detection)
async function findSimilarPackages(name) {
  if (!check_similar) return [];

  try {
    const response = await fetch(
      `https://registry.npmjs.org/-/v1/search?text=${encodeURIComponent(name)}&size=5`,
      { headers: { 'User-Agent': 'NexusForge-Agent/1.0.0' } }
    );

    if (!response.ok) return [];

    const data = await response.json();
    return (data.objects || [])
      .filter(obj => obj.package.name !== name)
      .map(obj => {
        const similarName = obj.package.name;
        // Simple typosquatting detection: Levenshtein distance <= 2
        const distance = levenshtein(name, similarName);
        return {
          name: similarName,
          weekly_downloads: obj.downloads?.weekly || 0,
          is_typosquatting_risk: distance <= 2 && distance > 0,
        };
      })
      .filter(p => p.is_typosquatting_risk);
  } catch {
    return [];
  }
}

function levenshtein(a, b) {
  const matrix = Array.from({ length: b.length + 1 }, (_, i) =>
    Array.from({ length: a.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0))
  );
  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      matrix[i][j] =
        b[i - 1] === a[j - 1]
          ? matrix[i - 1][j - 1]
          : 1 + Math.min(matrix[i - 1][j], matrix[i][j - 1], matrix[i - 1][j - 1]);
    }
  }
  return matrix[b.length][a.length];
}

// Main execution
const result = await checkPackage(package_name);
const similarPackages = await findSimilarPackages(package_name);

let recommendation;
if (result.exists === false) {
  recommendation = similarPackages.length > 0 ? 'similar_exists_warning' : 'use_this_name';
} else if (result.exists === true) {
  recommendation = result.data?.deprecated ? 'name_taken_but_deprecated' : 'name_taken_try_another';
} else {
  recommendation = 'similar_exists_warning';
}

console.log(JSON.stringify({
  available: result.exists === false,
  existing_package: result.exists ? result.data : null,
  similar_packages: similarPackages,
  recommendation,
  error: result.error || null,
}));
