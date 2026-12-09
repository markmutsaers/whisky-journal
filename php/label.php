<?php
/**
 * Whisky Journal label reading relay: forwards label photos from the app to the Claude API,
 * adding your API key on the server so it never reaches the phones.
 *
 * Install: upload label.php and label-config.php (copy label-config.example.php and fill it in)
 * to the same folder on your web host. In the app: Backup → Label reading → "Through my web host",
 * address https://your-site.nl/whisky/label.php and the access code from label-config.php.
 *
 * The app talks to it with the official Anthropic SDK (base URL = this file), so requests arrive as
 * POST label.php/v1/messages. Only label-reading requests pass: allowed models, one message,
 * a capped max_tokens, a daily limit and a valid access code.
 */

const ALLOWED_ORIGINS = [
    'https://markmutsaers.github.io',
    'http://localhost:5173',
    'http://localhost:4173',
];
const ALLOWED_BETAS = ['server-side-fallback-2026-07-01'];
const ALLOWED_KEYS = ['model', 'max_tokens', 'messages', 'output_config', 'fallbacks'];
const MAX_BODY_BYTES = 8 * 1024 * 1024;
const MAX_TOKENS = 4000;

function fail($status, $message)
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    // Same error shape as the Claude API, so the SDK shows a sensible error.
    echo json_encode(['type' => 'error', 'error' => ['type' => 'relay_error', 'message' => $message]]);
    exit;
}

// ---- CORS -------------------------------------------------------------------------------------------
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origin && in_array($origin, ALLOWED_ORIGINS, true)) {
    header('Access-Control-Allow-Origin: ' . $origin);
    header('Vary: Origin');
    header('Access-Control-Expose-Headers: request-id');
}
if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') {
    if ($origin && in_array($origin, ALLOWED_ORIGINS, true)) {
        header('Access-Control-Allow-Methods: POST, OPTIONS');
        // The SDK sends its own headers (anthropic-*, x-stainless-*); allow what the browser asks for.
        $req = $_SERVER['HTTP_ACCESS_CONTROL_REQUEST_HEADERS'] ?? '';
        if (preg_match('/^[A-Za-z0-9\-_, ]{0,1000}$/', $req)) header('Access-Control-Allow-Headers: ' . $req);
        header('Access-Control-Max-Age: 86400');
    }
    http_response_code(204);
    exit;
}
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    fail(405, 'label.php is a relay for the Whisky Journal app; it only accepts POST requests.');
}

// ---- Config & access code ---------------------------------------------------------------------------
$configFile = __DIR__ . '/label-config.php';
$config = is_file($configFile) ? require $configFile : [];
$apiKey = $config['api_key'] ?? getenv('ANTHROPIC_API_KEY') ?: '';
$accessCode = (string) ($config['access_code'] ?? '');
$models = $config['models'] ?? ['claude-opus-5-5', 'claude-sonnet-5-5', 'claude-haiku-5-5'];
$perDay = (int) ($config['max_per_day'] ?? 200);
$upstream = rtrim($config['upstream'] ?? 'https://api.anthropic.com', '/');

if ($apiKey === '' || strlen($accessCode) < 6) fail(500, 'label-config.php is missing or incomplete (api_key and an access_code of at least 6 characters).');
if (!hash_equals($accessCode, (string) ($_SERVER['HTTP_X_ACCESS_CODE'] ?? ''))) fail(403, 'Wrong access code.');

$path = $_SERVER['PATH_INFO'] ?? '';
if ($path !== '' && $path !== '/v1/messages') fail(404, 'Only /v1/messages is relayed.');

// ---- Validate the request ---------------------------------------------------------------------------
$raw = file_get_contents('php://input', false, null, 0, MAX_BODY_BYTES + 1);
if ($raw === false || strlen($raw) > MAX_BODY_BYTES) fail(413, 'Photo too large.');
$body = json_decode($raw, true);
if (!is_array($body)) fail(400, 'Invalid JSON.');
foreach (array_keys($body) as $k) if (!in_array($k, ALLOWED_KEYS, true)) fail(400, "Field '$k' is not allowed through this relay.");
if (!in_array($body['model'] ?? '', $models, true)) fail(400, 'Model not allowed: ' . ($body['model'] ?? ''));
if (!is_array($body['messages'] ?? null) || count($body['messages']) !== 1) fail(400, 'Exactly one message expected.');
$body['max_tokens'] = min((int) ($body['max_tokens'] ?? MAX_TOKENS), MAX_TOKENS);

// ---- Daily limit (protects your API budget) ---------------------------------------------------------
$counterDir = __DIR__ . '/cache-label';
if (!is_dir($counterDir)) @mkdir($counterDir, 0755, true);
if (is_dir($counterDir) && !is_file("$counterDir/.htaccess")) @file_put_contents("$counterDir/.htaccess", "Require all denied\n");
$counterFile = $counterDir . '/count-' . gmdate('Y-m-d') . '.txt';
$fh = @fopen($counterFile, 'c+');
if ($fh) {
    flock($fh, LOCK_EX);
    $count = (int) stream_get_contents($fh);
    if ($count >= $perDay) { flock($fh, LOCK_UN); fclose($fh); fail(429, "Daily limit of $perDay labels reached. Try again tomorrow."); }
    ftruncate($fh, 0); rewind($fh); fwrite($fh, (string) ($count + 1));
    flock($fh, LOCK_UN); fclose($fh);
}

// ---- Forward to the Claude API ----------------------------------------------------------------------
$headers = [
    'content-type: application/json',
    'x-api-key: ' . $apiKey,
    'anthropic-version: ' . (preg_match('/^\d{4}-\d{2}-\d{2}$/', $_SERVER['HTTP_ANTHROPIC_VERSION'] ?? '') ? $_SERVER['HTTP_ANTHROPIC_VERSION'] : '2023-06-01'),
];
$betas = array_values(array_intersect(array_map('trim', explode(',', $_SERVER['HTTP_ANTHROPIC_BETA'] ?? '')), ALLOWED_BETAS));
if ($betas) $headers[] = 'anthropic-beta: ' . implode(',', $betas);
if (!$betas) unset($body['fallbacks']); // fallbacks need the beta header

$url = $upstream . '/v1/messages' . (strpos($_SERVER['QUERY_STRING'] ?? '', 'beta=true') !== false ? '?beta=true' : '');
$ch = curl_init($url);
curl_setopt_array($ch, [
    CURLOPT_POST => true,
    CURLOPT_POSTFIELDS => json_encode($body, JSON_UNESCAPED_SLASHES),
    CURLOPT_HTTPHEADER => $headers,
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_HEADER => true,
    CURLOPT_TIMEOUT => 90,
]);
$resp = curl_exec($ch);
if ($resp === false) fail(502, 'Could not reach the Claude API: ' . curl_error($ch));
$status = (int) curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
$headerSize = (int) curl_getinfo($ch, CURLINFO_HEADER_SIZE);
curl_close($ch);

$respHeaders = substr($resp, 0, $headerSize);
if (preg_match('/^request-id:\s*(\S+)/mi', $respHeaders, $m)) header('request-id: ' . $m[1]);
http_response_code($status);
header('Content-Type: application/json; charset=utf-8');
echo substr($resp, $headerSize);
