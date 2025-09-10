#!/usr/bin/env node

/**
 * Cross-platform development startup script
 * Detects the operating system and runs the appropriate startup script
 */

const { spawn, exec } = require('child_process')
const path = require('path')
const fs = require('fs')
const os = require('os')

// Colors for console output
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
}

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`)
}

function logStatus(message) {
  log(`[SETUP] ${message}`, 'blue')
}

function logSuccess(message) {
  log(`[SUCCESS] ${message}`, 'green')
}

function logError(message) {
  log(`[ERROR] ${message}`, 'red')
}

function logWarning(message) {
  log(`[WARNING] ${message}`, 'yellow')
}

// Detect operating system
const platform = os.platform()
const isWindows = platform === 'win32'
const isMacOS = platform === 'darwin'
const isLinux = platform === 'linux'

logStatus('🚀 Starting Proactive Incident Detection & Advisory System')
console.log('===============================================================')

logStatus(`Detected platform: ${platform}`)

// Determine which script to run
let scriptPath
let scriptCommand

if (isWindows) {
  scriptPath = path.join(__dirname, '..', 'dev.ps1')
  scriptCommand = 'powershell.exe'
  scriptArgs = ['-ExecutionPolicy', 'Bypass', '-File', scriptPath]
} else {
  scriptPath = path.join(__dirname, '..', 'dev.sh')
  scriptCommand = scriptPath
  scriptArgs = []
}

// Check if the script exists
if (!fs.existsSync(scriptPath)) {
  logError(`Startup script not found: ${scriptPath}`)
  process.exit(1)
}

logStatus(`Running startup script: ${scriptPath}`)

// Function to handle cleanup
function cleanup() {
  logStatus('Shutting down all services...')
  process.exit(0)
}

// Set up signal handlers
process.on('SIGINT', cleanup)
process.on('SIGTERM', cleanup)

// Spawn the appropriate script
const child = spawn(scriptCommand, scriptArgs, {
  stdio: 'inherit',
  shell: isWindows,
  cwd: path.join(__dirname, '..'),
})

// Handle process events
child.on('error', (error) => {
  logError(`Failed to start script: ${error.message}`)
  process.exit(1)
})

child.on('exit', (code, signal) => {
  if (signal) {
    logWarning(`Script terminated by signal: ${signal}`)
  } else if (code !== 0) {
    logError(`Script exited with code: ${code}`)
    process.exit(code)
  } else {
    logSuccess('All services stopped gracefully')
    process.exit(0)
  }
})

// Keep the Node.js process running
process.stdin.resume()
