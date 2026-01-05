const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");

console.log("Resetting project and clearing all caches...");

// Function to safely execute commands
function safeExec(command, description) {
  try {
    console.log(`${description}...`);
    execSync(command, { stdio: "inherit" });
    console.log(`${description} completed successfully!`);
  } catch (error) {
    console.error(`Error during ${description.toLowerCase()}:`, error.message);
  }
}

// Function to safely remove directories
function safeRemoveDir(dirPath, description) {
  try {
    if (fs.existsSync(dirPath)) {
      console.log(`Removing ${description}...`);
      fs.rmSync(dirPath, { recursive: true, force: true });
      console.log(`${description} removed successfully!`);
    } else {
      console.log(`${description} not found, skipping...`);
    }
  } catch (error) {
    console.error(`Error removing ${description}:`, error.message);
  }
}

// Clear npm cache
safeExec("npm cache clean --force", "Clearing npm cache");

// Clear Expo cache
safeExec("npx expo install --fix", "Fixing Expo dependencies");

// Remove node_modules and reinstall
safeRemoveDir("node_modules", "node_modules directory");
safeRemoveDir("package-lock.json", "package-lock.json file");

// Remove Expo and Metro cache directories
safeRemoveDir(".expo", ".expo cache directory");
safeRemoveDir("node_modules/.cache", "Metro cache directory");
safeRemoveDir("tmp", "temporary files directory");

// Clear system-level caches (if they exist)
const os = require("os");
const homeDir = os.homedir();
safeRemoveDir(path.join(homeDir, ".expo"), "Global Expo cache");
safeRemoveDir(path.join(homeDir, ".metro"), "Global Metro cache");

// Reinstall dependencies
safeExec("npm install", "Reinstalling dependencies");

// Clear Expo cache one more time
safeExec("npx expo start --clear --no-dev --minify", "Final Expo cache clear");

console.log(
  "\n🎉 Complete cache cleanup finished!\n" +
    "All caches have been cleared:\n" +
    "- npm cache\n" +
    "- Expo cache\n" +
    "- Metro bundler cache\n" +
    "- Babel cache\n" +
    "- node_modules reinstalled\n\n" +
    'You can now run "npx expo start" to start with a completely clean environment.',
);
