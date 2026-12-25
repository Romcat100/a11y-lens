#!/usr/bin/env node

/**
 * Release script for A11y Lens
 *
 * Usage: npm run release <version>
 * Example: npm run release 0.4.0
 *
 * This script will:
 * 1. Update version in package.json and public/manifest.json
 * 2. Update CHANGELOG.md (convert [Unreleased] to new version)
 * 3. Build the project
 * 4. Run tests
 * 5. Commit the version bump
 * 6. Tag the commit
 * 7. Create zip in release/
 * 8. Optionally push to origin
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const readline = require('readline');

const ROOT_DIR = path.resolve(__dirname, '..');
const PACKAGE_JSON = path.join(ROOT_DIR, 'package.json');
const MANIFEST_JSON = path.join(ROOT_DIR, 'public', 'manifest.json');
const CHANGELOG_MD = path.join(ROOT_DIR, 'CHANGELOG.md');
const RELEASE_DIR = path.join(ROOT_DIR, 'release');
const DIST_DIR = path.join(ROOT_DIR, 'dist');

function run(cmd, options = {}) {
	console.log(`\n> ${cmd}`);
	try {
		execSync(cmd, { cwd: ROOT_DIR, stdio: 'inherit', ...options });
	} catch (error) {
		console.error(`Command failed: ${cmd}`);
		process.exit(1);
	}
}

function runSilent(cmd) {
	return execSync(cmd, { cwd: ROOT_DIR, encoding: 'utf-8' }).trim();
}

function readJson(filePath) {
	return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
}

function writeJson(filePath, data) {
	fs.writeFileSync(filePath, JSON.stringify(data, null, '\t') + '\n');
}

function getToday() {
	const now = new Date();
	const year = now.getFullYear();
	const month = String(now.getMonth() + 1).padStart(2, '0');
	const day = String(now.getDate()).padStart(2, '0');
	return `${year}-${month}-${day}`;
}

function updateVersion(newVersion) {
	console.log(`\nUpdating version to ${newVersion}...`);

	// Update package.json
	const pkg = readJson(PACKAGE_JSON);
	pkg.version = newVersion;
	writeJson(PACKAGE_JSON, pkg);
	console.log(`  Updated package.json`);

	// Update manifest.json
	const manifest = readJson(MANIFEST_JSON);
	manifest.version = newVersion;
	writeJson(MANIFEST_JSON, manifest);
	console.log(`  Updated public/manifest.json`);
}

function checkChangelog(newVersion) {
	const today = getToday();
	console.log(`\n----------------------------------------`);
	console.log(`Remember to update CHANGELOG.md!`);
	console.log(`Add a new section at the top:`);
	console.log(`\n## [${newVersion}] - ${today}`);
	console.log(`----------------------------------------`);
}

function createZip(version) {
	console.log(`\nCreating release zip...`);

	if (!fs.existsSync(RELEASE_DIR)) {
		fs.mkdirSync(RELEASE_DIR);
	}

	const zipName = `a11y-lens-v${version}.zip`;
	const zipPath = path.join(RELEASE_DIR, zipName);

	// Remove existing zip if present
	if (fs.existsSync(zipPath)) {
		fs.unlinkSync(zipPath);
	}

	// Use PowerShell on Windows, zip on Unix
	if (process.platform === 'win32') {
		run(`powershell -Command "Compress-Archive -Path 'dist/*' -DestinationPath '${zipPath}'"`, { stdio: 'pipe' });
	} else {
		run(`cd dist && zip -r '${zipPath}' .`, { stdio: 'pipe' });
	}

	const stats = fs.statSync(zipPath);
	const sizeMB = (stats.size / 1024 / 1024).toFixed(2);
	console.log(`  Created ${zipName} (${sizeMB} MB)`);
}

async function confirm(question) {
	const rl = readline.createInterface({
		input: process.stdin,
		output: process.stdout,
	});

	return new Promise((resolve) => {
		rl.question(question, (answer) => {
			rl.close();
			resolve(answer.toLowerCase() === 'y' || answer.toLowerCase() === 'yes');
		});
	});
}

async function main() {
	const args = process.argv.slice(2);
	const newVersion = args[0];

	if (!newVersion) {
		console.error('Usage: npm run release <version>');
		console.error('Example: npm run release 0.4.0');
		process.exit(1);
	}

	// Validate version format
	if (!/^\d+\.\d+\.\d+$/.test(newVersion)) {
		console.error('Invalid version format. Use semver (e.g., 0.4.0)');
		process.exit(1);
	}

	// Check for clean working tree
	const status = runSilent('git status --porcelain');
	if (status) {
		console.error('Working tree is not clean. Commit or stash changes first.');
		console.error(status);
		process.exit(1);
	}

	// Get current version
	const currentVersion = readJson(PACKAGE_JSON).version;
	console.log(`\nA11y Lens Release Script`);
	console.log(`========================`);
	console.log(`Current version: ${currentVersion}`);
	console.log(`New version: ${newVersion}`);

	// Update versions
	updateVersion(newVersion);

	// Remind about changelog
	checkChangelog(newVersion);

	// Build
	console.log('\nBuilding...');
	run('npm run build');

	// Test
	console.log('\nRunning tests...');
	run('npm run test:run');

	// Commit
	console.log('\nCommitting...');
	run('git add package.json public/manifest.json');
	run(`git commit -m "chore: bump version to ${newVersion}"`);

	// Tag
	console.log('\nTagging...');
	run(`git tag v${newVersion}`);

	// Create zip
	createZip(newVersion);

	console.log('\n========================================');
	console.log(`Release v${newVersion} prepared successfully!`);
	console.log('========================================\n');

	// Ask about pushing
	const shouldPush = await confirm('Push to origin? (y/n) ');
	if (shouldPush) {
		run('git push origin master --tags');
		console.log('\nPushed to origin!');
	} else {
		console.log('\nSkipped push. Run manually:');
		console.log('  git push origin master --tags');
	}

	console.log(`\nRelease zip: release/a11y-lens-v${newVersion}.zip`);
	console.log('Done!\n');
}

main().catch((error) => {
	console.error('Release failed:', error);
	process.exit(1);
});
