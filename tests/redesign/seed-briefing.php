<?php
declare(strict_types=1);
if (PHP_SAPI !== 'cli' || getenv('CI') !== 'true' || getenv('CSSV_DB_NAME') !== 'cssvista_briefing_test') throw new RuntimeException('Disposable local database required.');
require_once dirname(__DIR__, 2).'/public/api/_bootstrap_core.php';
require_once dirname(__DIR__, 2).'/public/api/_current_affairs.php';
putenv('CSSV_CURRENT_AFFAIRS_ALLOW_TEST_DATA=true');
$dataset=json_decode(file_get_contents(dirname(__DIR__, 2).'/examples/current-affairs/test-edition.json'),true,512,JSON_THROW_ON_ERROR);
$dataset['date']=ca_today();
$dataset['published_at']=$dataset['date'].'T00:00:00+05:00';
$pdo=cssv_db(); ca_ensure_schema($pdo); ca_publish($pdo,$dataset);
echo "Seeded explicitly fictional Current Affairs in the disposable test database only.\n";
