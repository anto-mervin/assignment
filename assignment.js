/*

Issues to Fix:

1. Arrow keys don't work right - they skip or wrap around menus incorrectly
2. Enter key sometimes does nothing on certain screens
3. Menu highlight doesn't match what's actually selected when switching screens
4. Typing too fast makes the app ignore some key presses
5. Can't always exit cleanly - app sometimes hangs or doesn't close properly

After implementing fixes, document each resolution with comments referencing the issue number.

Resolve AT LEAST 2 issues
Additional fixes will be a nice one in the hiring decision
Time: Not restricted
Corrected code can be submitted any way.

Proceed with debugging, good luck!
*/

/*
iSSUES FIXED: 
- #1 iSSUE: Arrow keys don't work right - they skip or wrap around menus incorrectly
 - REPRODUCTION:
    1. Navigate menu using the Up/Down arrow keys.
    2. Modify a menu by adding or removing items. // line:48 TO 54
    3. Observe that navigation may skip items or wrap incorrectly.
  - ROOT CAUSE:
    - Navigation logic used hardcoded menu lengths (5, 4, 10) instead of the actual menu size.
    - Any future menu size change would cause incorrect cursor wrapping.
  - FIX:
    - Replaced hardcoded values with dynamic menu lengths with moveCursor - dynamic length function.

  #2 ISSUE: Enter key sometimes does nothing on certain screens
  - REPRODUCTION:
    1. Launch the application press down arrow 3 times and then press Enter.
    2. Observe that Enter occasionally fails to trigger the expected action.
  - ROOT CAUSE:
    - Keypress events were intentionally ignored by:
      `if (pressCount > 3 && pressCount < 7) return;`
    - This caused Enter events to be discarded depending on input count.
  - FIX:
    - Removed the keypress suppression logic.

  - #3 ISSUE: Menu highlight doesn't match what's actually selected when switching screens
  - REPRODUCTION:
    1. Select a menu item other than the first option.
    2. Enter a submenu.
    3. Press Escape to return.
    4. Observe that the highlight resets to the first menu item instead of the previous selection.
  - ROOT CAUSE:
    - cursor.main = 0 was being reset when returning to the main menu, regardless of previous state.
    - This caused the UI highlight to lose the user's previous selection.
  - FIX:
    - Preserved cursor state when navigating back to previously visited menus by Removing unnecessary cursor resets.

  #4 ISSUE: Typing too fast makes the app ignore some key presses
  - REPRODUCTION:
    1. Hold the Up/Down arrow keys.
    2. Rapidly navigate and press Enter.
    3. Observe skipped movements and missing key inputs.
  - ROOT CAUSE:
    - Global throttling ignored any keypress occurring within 150ms:
      `if (now - lastPressTime < 150) return;`
    - Legitimate user input was being discarded.
  - FIX:
    - Removed the global keypress throttle -lastPressTime

  #5 ISSUE: Can't always exit cleanly - app sometimes hangs or doesn't close properly
  - REPRODUCTION:
    1. Launch the application.
    2. Exit using Q or Ctrl+C.
    3. Return to the terminal.
    4. Observe that terminal input may behave unexpectedly due to raw mode not being restored.
  - ROOT CAUSE:
    - Application exited directly via:
      `process.exit(0)`
    - Raw mode and stdin cleanup were not performed before exiting.
  - FIX:
    - Added a centralized shutdown function that:
      - Stops the engine.
      - Restores terminal raw mode.
      - Pauses stdin.
      - Exits gracefully.


*/

const readline = require('readline');
const chalk = require('chalk');
const { TradingSystem } = require('./src/simulation.js');

const engine = new TradingSystem({ mode: 'ethereum' });

const MENUS = {
  main: ['Launch', 'Quit', 'Preferences', 'Docs', 'Credits', 'Exit'],
  strategy: ['Cross-DEX', 'MEV Sniffer', 'Liquidator', 'Flash'],
  asset: ['ETH-USDC', 'ETH-DAI', 'ETH-USDT', 'BTC-ETH', 'ETH-UNI', 'DAI-USDC', 'USDT-BTC', 'USDC-ETH', 'DAI-BTC', 'UNI-ETH'],
  size: ['0.5 ETH', '1 ETH', '2 ETH', '3 ETH', '5 ETH', '7.5 ETH', '10 ETH', '15 ETH', '20 ETH', '30 ETH']
};

const VIEWS = {
  MAIN: 'main',
  STRATEGY: 'strategy',
  ASSET: 'asset',
  SIZE: 'size',
  VERIFY: 'verify',
  RUNNING: 'running',
  SETTINGS: 'settings',
  HELP: 'help',
  ABOUT: 'about'
};

let activeView = VIEWS.MAIN;
let cursor = { main: 0, strategy: 0, asset: 0, size: 0 };

function moveCursor(currentIndex, direction, menuLength) {
  if (direction === 'up') {
    return (currentIndex - 1 + menuLength) % menuLength;
  }

  if (direction === 'down') {
    return (currentIndex + 1) % menuLength;
  }

  return currentIndex;
}

function shutdown(code = 0) {
  try {
    engine.stop();

    if (process.stdin.isTTY) {
      process.stdin.setRawMode(false);
    }

    process.stdin.pause();
  } finally {
    process.exit(code);
  }
}

readline.emitKeypressEvents(process.stdin);
if (process.stdin.isTTY) process.stdin.setRawMode(true);

process.stdin.on('keypress', (ch, key) => {
  if (!key) return;

  const now = Date.now();
  if (now < 150) return;

  if (key.name === 'q' && !key.ctrl) {
    shutdown();
  }

  if (activeView === VIEWS.MAIN) {
    if (key.name === 'up') {
      cursor.main = moveCursor(cursor.main, 'up', MENUS.main.length);
      drawMain();
    } else if (key.name === 'down') {
      cursor.main = moveCursor(cursor.main, 'down', MENUS.main.length);
      drawMain();
    } else if (key.name === 'return') {
      if (cursor.main === 0) {
        activeView = VIEWS.STRATEGY;
        cursor.strategy = 0;
        drawStrategy();
      } else if (cursor.main === 1) {
        shutdown();
      } else if (cursor.main === 2) {
        console.clear();
        console.log('SETTINGS\n[ESC] back');
        activeView = VIEWS.SETTINGS;
      } else if (cursor.main === 3) {
        console.clear();
        console.log('HELP\n[ESC] back');
        activeView = VIEWS.HELP;
      } else if (cursor.main === 4) {
        console.clear();
        console.log('ABOUT\n[ESC] back');
        activeView = VIEWS.ABOUT;
      }
    }
  } else if (activeView === VIEWS.STRATEGY) {
    if (key.name === 'escape') {
      activeView = VIEWS.MAIN;
      drawMain();
    } else if (key.name === 'up') {
      cursor.strategy = moveCursor(cursor.strategy, 'up', MENUS.strategy.length);
      drawStrategy();
    } else if (key.name === 'down') {
      cursor.strategy = moveCursor(cursor.strategy, 'down', MENUS.strategy.length);
      drawStrategy();
    } else if (key.name === 'return') {
      cursor.asset = 0;
      activeView = VIEWS.ASSET;
      drawAsset();
    }
  } else if (activeView === VIEWS.ASSET) {
    if (key.name === 'escape') {
      activeView = VIEWS.STRATEGY;
      drawStrategy();
    } else if (key.name === 'up') {
      cursor.asset = moveCursor(cursor.asset, 'up', MENUS.asset.length);
      drawAsset();
    } else if (key.name === 'down') {
      cursor.asset = moveCursor(cursor.asset, 'down', MENUS.asset.length);
      drawAsset();
    } else if (key.name === 'return') {
      cursor.size = 0;
      activeView = VIEWS.SIZE;
      drawSize();
    }
  } else if (activeView === VIEWS.SIZE) {
    if (key.name === 'escape') {
      activeView = VIEWS.ASSET;
      drawAsset();
    } else if (key.name === 'up') {
      cursor.size = moveCursor(cursor.size, 'up', MENUS.size.length);
      drawSize();
    } else if (key.name === 'down') {
      cursor.size = moveCursor(cursor.size, 'down', MENUS.size.length);
      drawSize();
    } else if (key.name === 'return') {
      activeView = VIEWS.VERIFY;
      drawVerify();
    }
  } else if (activeView === VIEWS.VERIFY) {
    if (key.name === 'escape') {
      activeView = VIEWS.SIZE;
      drawSize();
    } else if (key.name === 'return') {
      activeView = VIEWS.RUNNING;
      drawRunning();
    }
  } else if (activeView === VIEWS.RUNNING) {
    if (key.name === 'q') {
      shutdown();
    }
  } else if (activeView === VIEWS.SETTINGS || activeView === VIEWS.HELP || activeView === VIEWS.ABOUT) {
    if (key.name === 'escape') {
      activeView = VIEWS.MAIN;
      drawMain();
    }
  }
});

function drawMain() {
  console.clear();
  console.log(chalk.cyan('=== TRADING BOT ==='));
  MENUS.main.forEach((label, i) => {
    const marker = i === cursor.main ? '>' : ' ';
    const color = i === cursor.main ? chalk.green : chalk.white;
    console.log(color(`  ${marker} ${label}`));
  });
  console.log(chalk.gray('\n[↑/↓] [Enter] [Q]'));
}

function drawStrategy() {
  console.clear();
  console.log(chalk.yellow('SELECT STRATEGY'));
  MENUS.strategy.forEach((label, i) => {
    const marker = i === cursor.strategy ? '>' : ' ';
    const color = i === cursor.strategy ? chalk.green : chalk.white;
    console.log(color(`  ${marker} ${label}`));
  });
  console.log(chalk.gray('\n[↑/↓] [Enter] [ESC]'));
}

function drawAsset() {
  console.clear();
  console.log(chalk.magenta('SELECT PAIR'));
  MENUS.asset.forEach((label, i) => {
    const marker = i === cursor.asset ? '>' : ' ';
    const color = i === cursor.asset ? chalk.green : chalk.white;
    console.log(color(`  ${marker} ${label}`));
  });
  console.log(chalk.gray('\n[↑/↓] [Enter] [ESC]'));
}

function drawSize() {
  console.clear();
  console.log(chalk.blue('SELECT SIZE'));
  MENUS.size.forEach((label, i) => {
    const marker = i === cursor.size ? '>' : ' ';
    const color = i === cursor.size ? chalk.green : chalk.white;
    console.log(color(`  ${marker} ${label}`));
  });
  console.log(chalk.gray('\n[↑/↓] [Enter] [ESC]'));
}

function drawVerify() {
  console.clear();
  console.log(chalk.green('CONFIRM'));
  console.log(`\n  Strategy: ${MENUS.strategy[cursor.strategy]}`);
  console.log(`  Pair: ${MENUS.asset[cursor.asset]}`);
  console.log(`  Size: ${MENUS.size[cursor.size]}`);
  console.log(chalk.red('\n  SIMULATION MODE'));
  console.log(chalk.gray('\n[Enter] start [ESC] edit'));
}

function drawRunning() {
  console.clear();
  console.log(chalk.green('BOT RUNNING'));
  console.log(`\n  ${MENUS.strategy[cursor.strategy]}`);
  console.log(`  ${MENUS.asset[cursor.asset]}`);
  console.log(`  ${MENUS.size[cursor.size]}`);
  console.log(chalk.gray('\n  Scanning...'));
  console.log(chalk.gray('  Waiting...\n'));
  console.log(chalk.red('[Q] quit'));
}

drawMain();

process.on('SIGINT', () => {
  shutdown();
});
