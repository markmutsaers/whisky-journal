<?php
// Copy this file to label-config.php (same folder as label.php) and fill it in.
// Keep it private: it is a PHP file, so the web server runs it instead of showing it.
return [
    // Your Claude API key from https://platform.claude.com (Settings → API keys).
    'api_key' => 'sk-ant-...',

    // A code you choose and enter in the app (Backup → Label reading). Share it only with friends who use the app.
    'access_code' => 'choose-a-long-code',

    // Maximum number of labels per day, to protect your budget.
    'max_per_day' => 200,

    // Models the app may use. Remove the ones you don't want to pay for.
    'models' => ['claude-opus-5-5', 'claude-sonnet-5-5', 'claude-haiku-5-5'],
];
