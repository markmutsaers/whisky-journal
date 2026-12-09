<?php
// Run: php php/test.php   (add "live" to also query the real shops)
require __DIR__ . '/prices.php';
$fails = 0;
function check($ok, $label) { global $fails; echo ($ok ? "ok   " : "FAIL ") . $label . "\n"; if (!$ok) $fails++; }
$fx = __DIR__ . '/../worker/test/fixtures/';
$s = shops();
$dg = $s['drankgigant']['parse'](file_get_contents($fx . 'drankgigant.html'));
check(count($dg) >= 5, 'drankgigant parses ' . count($dg) . ' products');
$l16 = current(array_filter($dg, function ($r) { return strpos($r['name'], '16') !== false; }));
check($l16 && $l16['price'] > 20 && substr($l16['url'], -5) === '.html', 'drankgigant Lagavulin 16: ' . json_encode($l16));
$ts = $s['topslijter']['parse'](file_get_contents($fx . 'topslijter.html'));
check(count($ts) >= 1 && $ts[0]['name'] === 'Lagavulin 16 Years Old' && $ts[0]['volume'] === '70 CL' && $ts[0]['price'] > 20, 'topslijter: ' . json_encode($ts[0] ?? null));
$sale = $s['topslijter']['parse'](file_get_contents($fx . 'topslijter-sale.html'));
$t10 = current(array_filter($sale, function ($r) { return $r['name'] === 'Talisker Whisky 10 Years Old'; }));
check($t10 && $t10['price'] == 38.99 && $t10['oldPrice'] == 46.99, 'topslijter sale price: ' . json_encode($t10));
check(relevance('Lagavulin 16', 'Lagavulin 16 Years Old') == 1, 'relevance exact');
check(relevance('Lagavulin 16', 'Lagavulin 8 Years') < 0.5, 'relevance other age');
check(relevance('Lagavulin 16', 'Lagavulin Distillers Edition') < 0.5, 'relevance missing age');
check(relevance('Ardbeg Uigeadail', 'Ardbeg Uigeadail 70cl') == 1, 'relevance name');
if (($argv[1] ?? '') === 'live') {
    foreach (['Lagavulin 16', 'Talisker 10'] as $q) {
        $r = search_all($q);
        foreach ($r['shops'] as $shop) {
            $txt = $shop['error'] ?? implode('; ', array_map(function ($x) { return "{$x['name']} {$x['volume']} €{$x['price']}"; }, $shop['results']));
            echo "     $q @ {$shop['shop']}: $txt\n";
        }
        check(count($r['shops'][0]['results']) > 0, "live $q has Drankgigant results");
    }
}
exit($fails ? 1 : 0);
