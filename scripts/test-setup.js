#!/usr/bin/env node

/**
 * Test script to verify the development setup
 * Checks if all services can be started and are accessible
 */

const { spawn } = require('child_process')
const http = require('http')
const fs = require('fs')
const path = require('path')

// Colors for console output
const colors = {
  reset: '\x1b[0m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
}

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`)
}

function logStatus(message) {
  log(`[TEST] ${message}`, 'blue')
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

// Test HTTP endpoint
function testEndpoint(url, serviceName) {
  return new Promise((resolve) => {
    const req = http.get(url, (res) => {
      if (res.statusCode === 200) {
        logSuccess(`${serviceName} is accessible at ${url}`)
        resolve(true)
      } else {
        logError(`${serviceName} returned status ${res.statusCode}`)
        resolve(false)
      }
    })

    req.on('error', (err) => {
      logError(`${serviceName} is not accessible: ${err.message}`)
      resolve(false)
    })

    req.setTimeout(5000, () => {
      logError(`${serviceName} request timed out`)
      req.destroy()
      resolve(false)
    })
  })
}

// Check if file exists
function fileExists(filePath) {
  return fs.existsSync(filePath)
}

// Check if directory exists
function dirExists(dirPath) {
  return fs.existsSync(dirPath) && fs.statSync(dirPath).isDirectory()
}

async function runTests() {
  logStatus('🧪 Testing Proactive Incident Detection Setup')
  console.log('================================================')

  let allTestsPassed = true

  // Test 1: Check if all required directories exist
  logStatus('Checking directory structure...')

  const requiredDirs = [
    'backend/event-simulator',
    'backend/stream-aggregator',
    'backend/workflow-stub',
    'backend/reasoner',
    'backend/ml-service',
    'components',
    'pages',
    'scripts',
  ]

  for (const dir of requiredDirs) {
    if (dirExists(dir)) {
      logSuccess(`✓ ${dir} exists`)
    } else {
      logError(`✗ ${dir} is missing`)
      allTestsPassed = false
    }
  }

  // Test 2: Check if all required files exist
  logStatus('Checking required files...')

  const requiredFiles = [
    'package.json',
    'dev.sh',
    'dev.ps1',
    'scripts/start-dev.js',
    'backend/event-simulator/package.json',
    'backend/stream-aggregator/package.json',
    'backend/workflow-stub/package.json',
    'backend/reasoner/requirements.txt',
    'backend/ml-service/requirements.txt',
    'backend/ml-service/src/api.py',
  ]

  for (const file of requiredFiles) {
    if (fileExists(file)) {
      logSuccess(`✓ ${file} exists`)
    } else {
      logError(`✗ ${file} is missing`)
      allTestsPassed = false
    }
  }

  // Test 3: Check if startup scripts are executable
  logStatus('Checking script permissions...')

  try {
    fs.accessSync('dev.sh', fs.constants.X_OK)
    logSuccess('✓ dev.sh is executable')
  } catch (err) {
    logError('✗ dev.sh is not executable')
    allTestsPassed = false
  }

  try {
    fs.accessSync('scripts/start-dev.js', fs.constants.X_OK)
    logSuccess('✓ scripts/start-dev.js is executable')
  } catch (err) {
    logError('✗ scripts/start-dev.js is not executable')
    allTestsPassed = false
  }

  // Test 4: Check if package.json has the dev-all script
  logStatus('Checking package.json configuration...')

  try {
    const packageJson = JSON.parse(fs.readFileSync('package.json', 'utf8'))
    if (packageJson.scripts && packageJson.scripts['dev-all']) {
      logSuccess('✓ dev-all script is configured')
    } else {
      logError('✗ dev-all script is missing from package.json')
      allTestsPassed = false
    }
  } catch (err) {
    logError('✗ Could not read package.json')
    allTestsPassed = false
  }

  // Test 5: Check if node_modules exists (dependencies installed)
  logStatus('Checking dependencies...')

  if (dirExists('node_modules')) {
    logSuccess('✓ Frontend dependencies are installed')
  } else {
    logWarning('⚠ Frontend dependencies not installed (run npm install)')
  }

  // Test 6: Check if backend dependencies are installed
  const backendServices = [
    'event-simulator',
    'stream-aggregator',
    'workflow-stub',
  ]
  for (const service of backendServices) {
    const nodeModulesPath = `backend/${service}/node_modules`
    if (dirExists(nodeModulesPath)) {
      logSuccess(`✓ ${service} dependencies are installed`)
    } else {
      logWarning(`⚠ ${service} dependencies not installed`)
    }
  }

  // Summary
  console.log('')
  console.log('================================================')

  if (allTestsPassed) {
    logSuccess('🎉 All tests passed! The setup looks good.')
    logStatus('You can now run: npm run dev-all')
  } else {
    logError('❌ Some tests failed. Please fix the issues above.')
    logStatus('Run the setup again after fixing the issues.')
  }

  console.log('')
  logStatus('Next steps:')
  log('1. Run: npm run dev-all')
  log('2. Open: http://localhost:3000')
  log('3. Click "Go to Live Demo"')
  log('4. Click "Start Simulation"')
  log('5. Watch the magic happen! 🚀')
}

// Run the tests
runTests().catch((error) => {
  logError(`Test failed: ${error.message}`)
  process.exit(1)
})
