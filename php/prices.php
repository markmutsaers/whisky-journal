<?php
/**
 * Whisky Journal price service: a single PHP file for ordinary web hosting (no Cloudflare needed).
 *
 * Upload this file to your web host, e.g. https://example.nl/whisky/prices.php, and enter that address
 * in the app (Backup → Price check). Test it in a browser: prices.php?q=talisker+10
 *
 * Needs PHP 7.4+ with curl (or allow_url_fopen). Results are cached for 6 hours in a cache folder next to
 * this file, so each bottle is fetched from the shops at most a few times a day.
 *
 * Same logic as worker/src/shops.js. Gall & Gall and Drankdozijn block automated requests, so they are
 * returned as links only; please don't try to get around that.
 */

// ---- Settings -------------------------------------------------------------------------------------------
// Websites allowed to use this service from a browser. Add your own domain if you host the app yourself.
const ALLOWED_ORIGINS = [
    'https://markmutsaers.github.io',
    'http://localhost:5173',
    'http://localhost:4173',
];
const CACHE_SECONDS = 6 * 3600;
const CACHE_DIR = __DIR__ . '/cache-prices';
const USER_AGENT = 'WhiskyJournalPriceCheck/1.0 (personal price lookup; low volume)';
// ---------------------------------------------------------------------------------------------------------

function decode_html($s)
{
    $s = html_entity_decode($s, ENT_QUOTES | ENT_HTML5, 'UTF-8');
    return trim(preg_replace('/\s+/u', ' ', $s));
}

function to_number($s)
{
    if ($s === null || $s === '') return null;
    $s = preg_replace('/[^\d,.]/', '', $s);
    $s = preg_replace('/\.(?=\d{3}\b)/', '', $s); // thousands separator
    $n = (float) str_replace(',', '.', $s);
    return $n > 0 ? $n : null;
}

function m($pattern, $subject, $group = 1)
{
    return preg_match($pattern, $subject, $mm) ? $mm[$group] : null;
}

function shops()
{
    return [
        'drankgigant' => [
            'name' => 'Drankgigant',
            'url' => function ($q) { return 'https://www.drankgigant.nl/catalogsearch/result/?q=' . rawurlencode($q); },
            'parse' => function ($html) {
                $out = [];
                foreach (array_slice(preg_split('/<form\s+method="post"\s+id="productForm/', $html), 1) as $card) {
                    $url = m('#href="(https://www\.drankgigant\.nl/[^"]+?\.html)"#', $card);
                    $name = m('#class="product-item-link[^"]*"[^>]*>([\s\S]*?)</a>#', $card);
                    $price = m('#data-price-amount="([\d.]+)"\s+data-price-type="finalPrice"#', $card);
                    $old = m('#data-price-amount="([\d.]+)"\s+data-price-type="oldPrice"#', $card);
                    $vol = m('#inhoud-label[^>]*>\s*([^<]+?)\s*<#', $card);
                    if ($url && $name && $price) {
                        $out[] = ['name' => decode_html($name), 'url' => $url, 'price' => (float) $price,
                            'oldPrice' => $old ? (float) $old : null, 'volume' => $vol ? decode_html($vol) : ''];
                    }
                }
                return $out;
            },
        ],
        'topslijter' => [
            'name' => 'Topslijter',
            'url' => function ($q) { return 'https://www.uwtopslijter.nl/assortiment?q=' . rawurlencode($q); },
            'parse' => function ($html) {
                $out = [];
                foreach (array_slice(preg_split("/<li class='productListItem/", $html), 1) as $card) {
                    $path = m("#href='(/assortiment/[^']+)'#", $card);
                    $name = m("#alt='([^']+)'#", $card);
                    // Normal: "€ 89,99". On sale: <span class='regular'>€ 46,99</span> <span class='action'>€ 38,99</span>.
                    $field = (string) m("#PropertyValue--price'>([\s\S]*?)</dd>#", $card);
                    preg_match_all('/\d[\d.]*,\d{2}/', strip_tags(str_replace('<', ' <', $field)), $am);
                    $amounts = $am[0];
                    $onSale = strpos($field, "class='action'") !== false && count($amounts) > 1;
                    $price = $onSale ? end($amounts) : ($amounts[0] ?? null);
                    $vol = m("#PropertyValue--volume'>([^<]+)<#", $card);
                    if ($path && $name && $price) {
                        $out[] = ['name' => decode_html($name), 'url' => 'https://www.uwtopslijter.nl' . $path,
                            'price' => to_number($price), 'oldPrice' => $onSale ? to_number($amounts[0]) : null,
                            'volume' => $vol ? decode_html($vol) : ''];
                    }
                }
                return $out;
            },
        ],
    ];
}

function link_only($q)
{
    return [
        ['shop' => 'Gall & Gall', 'searchUrl' => 'https://www.gall.nl/zoeken/?q=' . rawurlencode($q)],
        ['shop' => 'Drankdozijn', 'searchUrl' => 'https://www.drankdozijn.nl/zoeken?zoekterm=' . rawurlencode($q)],
    ];
}

function words($s)
{
    $s = mb_strtolower($s, 'UTF-8');
    if (class_exists('Normalizer')) $s = preg_replace('/\p{Mn}/u', '', Normalizer::normalize($s, Normalizer::FORM_D));
    preg_match_all('/[a-z0-9]+/', $s, $mm);
    return $mm[0];
}

/** 0..1: share of query words found in the product name; numbers (age, vintage) must match. */
function relevance($query, $name)
{
    static $stop = ['the', 'year', 'years', 'yo', 'old', 'jaar', 'single', 'malt', 'scotch', 'whisky', 'whiskey', 'cl', 'ml'];
    $q = array_values(array_filter(words($query), function ($w) use ($stop) { return !in_array($w, $stop, true); }));
    if (!$q) return 0;
    $n = array_flip(words($name));
    $hit = 0;
    foreach ($q as $w) if (isset($n[$w])) $hit++;
    $nums = array_filter($q, function ($w) { return ctype_digit($w); });
    $clash = $nums && !array_filter($nums, function ($w) use ($n) { return isset($n[$w]); });
    return ($clash ? 0.3 : 1) * $hit / count($q);
}

function is_full_bottle($r)
{
    if (preg_match('/(^|\D)(70\s*cl|0[.,]7\s*l|700\s*ml)/i', $r['volume'])) return 1;
    return ($r['volume'] === '' && !preg_match('/\bklein|mini/i', $r['name'])) ? 1 : 0;
}

function http_get($url)
{
    if (function_exists('curl_init')) {
        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_FOLLOWLOCATION => true,
            CURLOPT_MAXREDIRS => 5,
            CURLOPT_TIMEOUT => 15,
            CURLOPT_USERAGENT => USER_AGENT,
            CURLOPT_HTTPHEADER => ['Accept-Language: nl-NL,nl;q=0.9'],
            CURLOPT_ENCODING => '',
        ]);
        $body = curl_exec($ch);
        $status = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $err = curl_error($ch);
        curl_close($ch);
        return [$status, $body === false ? '' : $body, $err];
    }
    $ctx = stream_context_create(['http' => ['timeout' => 15, 'ignore_errors' => true,
        'header' => "User-Agent: " . USER_AGENT . "\r\nAccept-Language: nl-NL,nl;q=0.9\r\n"]]);
    $body = @file_get_contents($url, false, $ctx);
    $status = isset($http_response_header[0]) ? (int) m('#\s(\d{3})\s#', $http_response_header[0] . ' ') : 0;
    return [$status, $body === false ? '' : $body, $body === false ? 'request failed' : ''];
}

function search_shop($shop, $query)
{
    $url = $shop['url']($query);
    [$status, $body, $err] = http_get($url);
    if ($status !== 200) {
        return ['shop' => $shop['name'], 'searchUrl' => $url, 'error' => $err ?: "HTTP $status", 'results' => []];
    }
    $results = [];
    foreach ($shop['parse']($body) as $r) {
        $r['relevance'] = round(relevance($query, $r['name']), 2);
        if ($r['relevance'] >= 0.5) $results[] = $r;
    }
    usort($results, function ($a, $b) {
        return [is_full_bottle($b), $b['relevance'], $a['price']] <=> [is_full_bottle($a), $a['relevance'], $b['price']];
    });
    return ['shop' => $shop['name'], 'searchUrl' => $url, 'results' => array_slice($results, 0, 5)];
}

function search_all($query)
{
    $shops = [];
    foreach (shops() as $shop) $shops[] = search_shop($shop, $query);
    return ['query' => $query, 'checkedAt' => gmdate('c'), 'shops' => $shops, 'links' => link_only($query)];
}

// ---- Request handling (skipped when included by the tests) ----------------------------------------------
if (PHP_SAPI === 'cli' && realpath($_SERVER['SCRIPT_FILENAME'] ?? '') !== __FILE__) return;
if (PHP_SAPI === 'cli') { // php prices.php "lagavulin 16"
    echo json_encode(search_all($argv[1] ?? 'talisker 10'), JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE), "\n";
    return;
}

$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origin && in_array($origin, ALLOWED_ORIGINS, true)) {
    header('Access-Control-Allow-Origin: ' . $origin);
    header('Vary: Origin');
}
header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'OPTIONS') {
    header('Access-Control-Allow-Methods: GET');
    exit;
}

$q = trim(mb_substr((string) ($_GET['q'] ?? ''), 0, 100));
if (mb_strlen($q) < 3) {
    http_response_code(400);
    echo json_encode(['error' => 'Use prices.php?q=… (at least 3 characters)']);
    exit;
}

$cacheFile = CACHE_DIR . '/' . sha1(mb_strtolower($q)) . '.json';
if (is_file($cacheFile) && filemtime($cacheFile) > time() - CACHE_SECONDS) {
    header('X-Cache: HIT');
    readfile($cacheFile);
    exit;
}

$json = json_encode(search_all($q), JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
if (!is_dir(CACHE_DIR)) @mkdir(CACHE_DIR, 0755, true);
if (is_dir(CACHE_DIR) && !is_file(CACHE_DIR . '/.htaccess')) @file_put_contents(CACHE_DIR . '/.htaccess', "Require all denied\n");
@file_put_contents($cacheFile, $json, LOCK_EX);
header('X-Cache: MISS');
echo $json;
