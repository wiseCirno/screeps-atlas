export const languages={'en':'English','zh-CN':'简体中文','ru':'Русский','ja':'日本語'}
export const messages=Object.fromEntries(`overview|Overview|概览|Обзор|概要
conflicts|PvP rankings|PvP 排行榜|Рейтинг PvP|PvPランキング
market|Financial statistics|财务统计|Финансы|財務統計
quotes|Market|市场|Рынок|マーケット
marketColor|Market colors|行情涨跌颜色|Цвета рынка|相場の配色
marketWatch|Quotes|物资行情|Котировки|相場一覧
recommend|Recommended sales|推荐出售的物资|Рекомендации к продаже|売却候補
avgDay|Daily average|日均成交价|Средняя за день|日次平均
movePct|Change|涨跌幅|Изменение|騰落率
refPrice|Index price|参考价|Индекс|参考価格
buyers|Buy orders|买单数|Покупка|買い注文数
sellers|Sell orders|卖单数|Продажа|売り注文数
bid|Best bid|最高买价|Лучшая покупка|最高買値
ask|Best ask|最低卖价|Лучшая продажа|最低売値
histHigh|High|区间高点|Максимум|高値
histLow|Low|区间低点|Минимум|安値
tradeVol|Volume|成交量|Объём|出来高
demand|Bid size|求购量|Спрос|買い数量
supply|Ask size|在售量|Предложение|売り数量
orderbook|Order book|买卖盘口|Стакан|注文板
historyWindow|Last 15 days · Daily average and volume|近 15 天 · 日均成交价与成交量|15 дней · Средняя цена и объём|直近15日 · 日次平均と出来高
loadedBooks|Order books loaded|已读盘口|Стаканы загружены|取得済み注文板
quoteGuide|Books and history load in the background. Prices and availability can change. The table compares daily averages over up to 15 trading days.|后台按额度逐步读取每种资源的盘口和历史。表格高低点取最近 15 个有成交记录的日均价，实际下单前请核对最新挂单。|Заявки и история загружаются в фоне. Таблица сравнивает средние цены за 15 торговых дней.|板と履歴を順次取得。表の高値・安値は直近15取引日の日次平均から算出。
previousAsset|Previous resource|上一种物资|Предыдущий ресурс|前の資源
nextAsset|Next resource|下一种物资|Следующий ресурс|次の資源
playTape|Start rotation|开始轮播|Запустить показ|自動切替を開始
pauseTape|Pause rotation|暂停轮播|Остановить показ|自動切替を停止
historyCount|History|历史|История|履歴
pauseFeed|Pause loading|暂停采集|Пауза|取得を停止
resumeFeed|Resume loading|继续采集|Продолжить|取得を再開
nextRead|Next request in|下次请求|До запроса|次の取得
dailyLine|Daily average|日均走势|Средняя|日次平均
weekK|Weekly candles|周 K|Неделя|週足
dayK|Daily candles|日 K|День|日足
intraday|Samples|分时采样|Замеры|時系列
sampleCount|Samples|采样数|Замеры|標本数
overlay|Price overlay|主图指标|Индикатор цены|主指標
study|Technical indicator|副图指标|Индикатор|補助指標
none|None|无|Нет|なし
midNote|Local bid/ask midpoint samples. No trade volume. One sample gives a flat candle.|本机最优买卖价中点采样，无成交量。单次采样显示为横线。|Замеры середины спреда без объёма. Одна точка даёт плоскую свечу.|板の仲値を端末で記録。出来高なし。1点は横線になります。
weekNote|Weekly OHLC from daily average prices, starting Monday UTC.|周 K 取每周日均成交价的开、高、低、收，按 UTC 周一分组。|Свечи из средних дневных цен, с понедельника UTC.|日次平均から週足を集計。UTC月曜始まり。
dayNote|Daily averages. Hover for prices, click to pin or use the arrow keys.|日均成交价。悬停查看价格，点击固定，左右键切换。|Средние цены за день. Наведите для просмотра, нажмите для фиксации или используйте стрелки.|日次の平均取引価格。カーソルを合わせて価格を表示し、クリックで固定、左右キーで移動。
warmup|Short history. Indicators are warming up.|历史较短，指标预热中。|Короткая история. Индикаторы прогреваются.|履歴が短く、指標は初期値です。
awaitSamples|Waiting for a two-sided order book.|等待读取同时有买单和卖单的盘口。|Ожидаются заявки обеих сторон.|売りと買いの板を待っています。
noSales|No positive opportunities in loaded bids.|已读取的买单里暂未发现有正收益的机会。|Нет выгодных заявок.|取得済みの買い注文には売却候補がありません。
needHome|Sync an overview with an active terminal for estimates.|同步带有可用 Terminal 的概览后可估算。|Для расчёта обновите обзор с терминалом.|稼働中のターミナルを含む概要を同期してください。
sellGuide|Loaded bids only · up to 1,000 units. Deducts freight and indexed inputs or the raw material’s index price. Check reserves before selling.|仅比较已读取的买单，每批最多 1,000 单位。扣除运费和按参考价估算的原料成本，原料直接出售则与参考价比较。出售前请核对储备。|До 1 000 единиц из загруженных заявок. Учтены доставка и стоимость сырья по индексу. Проверьте резервы.|取得済みの注文で最大1,000単位。送料と原料参考額を控除。売却前に在庫を確認してください。
inStock|In stock|有库存|В наличии|在庫あり
toProduce|Needs stock|需备货|Нужен запас|在庫不足
estimatedEdge|Est. spread|预计差额|Разница|推定差額
materials|Input cost|原料估值|Сырьё|原料費
quoteReadAt|Book as of|盘口时间|Время заявок|板の取得時刻
quoteQty|Quantity|数量|Количество|数量
freightCost|Freight|运费|Доставка|送料
quoteRoute|Route|运输路线|Маршрут|輸送経路
statsUnavailable|History unavailable|暂无历史数据|История недоступна|履歴なし
settings|Preferences|偏好设置|Настройки|設定
system|System|跟随系统|Системная|システム
dark|Dark|深色|Тёмная|ダーク
light|Light|浅色|Светлая|ライト
theme|Appearance|外观|Оформление|外観
language|Language|语言|Язык|言語
font|Font family|界面字体|Шрифт|フォント
custom|Choose a font installed on this device.|选择这台电脑上已安装的字体。|Выберите установленный шрифт.|このデバイスのフォントを選択します。
systemFont|System default|系统默认|Системный шрифт|システム標準
fontSearch|Search fonts|搜索字体名称|Найти шрифт|フォントを検索
noFonts|No matching fonts|未找到匹配的字体|Шрифты не найдены|該当するフォントがありません
fontError|Could not load the font list.|无法读取字体列表。|Не удалось загрузить шрифты.|フォント一覧を取得できませんでした。
size|Text scale|界面缩放|Масштаб|表示倍率
defaultShard|Automatically select the first shard with an owned room, or choose a shard.|自动选择第一个拥有主房的分片，也可手动指定。|Автоматически выбрать первый шард с владениями или указать вручную.|所有部屋のある最初のシャードを自動選択、または手動で指定します。
autoShard|Automatic|自动|Авто|自動
shard|Shard|分片|Шард|シャード
account|Account|账号|Аккаунт|アカウント
signout|Disconnect|断开连接|Отключить|ログアウト
connect|Connect account|连接账号|Подключить аккаунт|アカウントを接続
tag|Connect to Screeps|连接 Screeps|Ваша панель Screeps World|Screeps World ダッシュボード
guide|Create a dedicated auth token on Screeps to connect your account.|在 Screeps 官网创建专用授权令牌，连接你的游戏账号。|Создайте отдельный токен в Screeps для подключения аккаунта.|Screeps 公式サイトで専用の認証トークンを作成します。
getToken|Get token|获取令牌|Создать токен в Screeps|公式サイトでトークンを作成
pasteToken|Paste your token|粘贴授权令牌|Вставьте токен|トークンを貼り付け
token|Auth token|授权令牌|Токен|認証トークン
preview|Explore sample data|查看示例数据|Пример данных|サンプルを見る
demo|Demo|演示数据|Демо|デモ
refresh|Refresh|刷新|Обновить|更新
local|Local time|本地时间|Местное время|現地時間
back|Back|返回|Назад|戻る
apply|Apply|应用|Применить|適用
network|Could not reach Screeps. Check your connection.|无法连接 Screeps，请检查网络。|Нет связи с Screeps.|Screeps に接続できません。
limited|API rate limit reached. Try again later.|接口限流，请稍后重试。|Лимит запросов. Повторите позже.|リクエスト上限に達しました。
invalid|Check the input format.|请检查输入格式。|Проверьте формат.|入力形式を確認してください。
incomplete|Incomplete snapshot. Retry after the period changes.|快照不完整，请稍后重试。|Неполные данные. Повторите позже.|データが不完全です。再試行してください。
unavailable|Data unavailable. Check your token permissions.|数据不可用，请检查令牌权限。|Нет данных. Проверьте права токена.|データがありません。権限を確認してください。
denied|Invalid token or missing permission.|令牌无效或权限不足。|Неверный токен или нет доступа.|トークンまたは権限を確認してください。
loading|Updating|正在同步|Обновление|同期中
discoveryFailed|Map ownership unavailable. Only verified home rooms are included.|暂时无法读取地图归属，当前仅统计已核验的主房。|Данные карты недоступны. Учтены только подтверждённые свои комнаты.|マップ情報を取得できません。確認済みの所有部屋のみ集計しています。
redGain|Red up|红涨|Рост красным|上昇は赤
redLoss|Red down|红跌|Спад красным|下落は赤
greenGain|Green up|绿涨|Рост зелёным|上昇は緑
greenLoss|Green down|绿跌|Спад зелёным|下落は緑
localHistory|Local history|本地历史记录|Локальная история|ローカル履歴
ledgerRetention|Ledger retention|账单保留时间|Срок хранения операций|取引履歴の保存期間
quoteRetention|Market retention|市场行情保留时间|Срок хранения котировок|相場の保存期間
ledgerHint|Transactions and prices used for cost estimates.|保留交易流水及核算成本所需的价格。|Операции и цены для расчёта затрат.|取引明細と原価計算に必要な価格を保存します。
quoteHint|Daily averages, sampled prices and the latest order book.|保留日均价、盘口中点采样和最新买卖盘。|Средние цены, замеры и последний стакан.|日次平均、仲値のサンプル、直近の注文板を保存します。
historyHint|Archives stay on this device after sign-out. Saving a shorter period trims older records. Snapshot only clears that archive.|历史记录仅保存在本机，退出登录后仍保留。缩短期限并保存会清理较早记录，选「仅快照」并保存会清除对应归档。|Архивы остаются на устройстве после выхода. Сокращение срока удалит старые записи. «Только снимок» очищает архив при сохранении.|履歴はログアウト後も端末に残ります。保存期間を短くすると古い記録が削除され、「スナップショットのみ」で該当の履歴を消去します。
snapshotOnly|Snapshot only|仅快照|Только снимок|スナップショットのみ
forever|Forever|永久保留|Бессрочно|無期限
all|All|全部|Все|すべて
empty|No records|暂无记录|Нет данных|データなし
emptyShard|No owned rooms on this shard. Try another shard or explore the conflict radar.|这个分片没有主房，可以切换分片或查看战区。|Нет своих комнат. Смените шард или откройте сражения.|所有する部屋がありません。別のシャードを選択してください。
expandRoom|Enlarge room map|放大房间地图|Увеличить карту комнаты|ルームの地図を拡大
mapInspect|Click a tile to inspect it|点击格子查看坐标和对象|Нажмите на клетку для просмотра|マスをクリックして詳細を表示
rock|Wall|地形墙|Скала|地形の壁
swamp|Swamp|沼泽|Болото|沼地
plain|Plain|平地|Равнина|平地
unknownGround|Terrain unavailable|地形数据不可用|Рельеф недоступен|地形データなし
live|Open room in Screeps|在游戏中打开房间|Комната|ルーム
rooms|Room comparison|房间表现|Комнаты|部屋の比較
room|Room|房间|Комната|部屋
homes|Owned|主房|Свои|所有
mines|Reserved|外矿|Резерв|予約
energy|Energy|能量|Энергия|エネルギー
harvest|Energy harvested|能量采集|Добыто энергии|エネルギー採取
repair|Build & repair|建造与维修|Стройка и ремонт|建設・修理
spawn|Spawning|孵化耗能|Создание крипов|生成コスト
upgrade|Controller upgrades|控制器升级|Улучшения|制御装置の強化
parts|Body parts|身体部件|Части тела|パーツ
growth|Upgrading|升级|Развитие|強化
made|Parts spawned|孵化部件|Создано частей|生成パーツ
lost|Parts lost|损失部件|Потеряно частей|損失パーツ
expense|Energy used|三项耗能|Расход|消費
balance|Energy flow|能量收支|Баланс энергии|エネルギー収支
interval|Current|本时段|Сейчас|現在
chartNote|3h buckets. Dashed lines show the partial period. Usage includes building, repairs, spawning and upgrades.|每段 3 小时，虚线为未结束时段。耗能含建修、孵化和升级。|Периоды по 3 ч. Пунктир — текущий период. Расход на стройку, ремонт, крипов и улучшения.|3時間ごとに集計。破線は進行中。消費は建設、修理、生成、強化の合計。
controller|Controller|控制器|Контроллер|コントローラー
progress|Progress|升级进度|Прогресс|進捗
creeps|Creeps|驻房单位|Крипы|クリープ
mineral|Mineral|矿物|Минерал|鉱物
shield|Min. rampart|最低护盾|Мин. барьер|最小防壁
stock|Stored energy|两仓能量|Запас энергии|貯蔵エネルギー
sites|Sites|工地|Стройки|建設中
road|Roads|道路|Дороги|道路
source|Source|能源节点|Источник|エネルギー源
extension|Extension|扩展|Расширение|拡張
lab|Lab|实验室|Лаборатория|ラボ
wall|Rampart|护盾|Барьер|防壁
previewRoom|Select a row to inspect a room. ↗ opens Screeps. Stored energy combines storage and terminal.|点击行查看地图，↗ 在游戏中打开。两仓能量合计 Storage 和 Terminal。|Выберите строку для просмотра. ↗ открывает комнату. Запас включает склад и терминал.|行を選択して地図を表示。↗ で実況。貯蔵量は倉庫とターミナルの合計。
skipped|Skipped|未计入|Пропущено|除外
credits|Account credits|账户余额|Кредиты|クレジット
powerTab|Power|Power|Power|Power
periodNote|3-hour intervals. The dashed line marks the current interval.|每段 3 小时，虚线为未结束时段。|Интервал 3 ч. Пунктир обозначает текущий период.|3時間ごとに集計。破線は進行中。
powerStock|Stored Power|两仓 Power|Запас Power|Power 在庫
powerBuffer|Power in spawns|待处理 Power|Power в Power Spawn|処理待ち Power
accountPower|Account Power|账号 Power|Power аккаунта|アカウント Power
toNext|To next GPL|距下一级 GPL|До следующего GPL|次の GPL まで
power|Power processed|已处理 Power|Обработано Power|処理 Power
territories|Room rankings|房间数量榜|Владения|所有部屋ランキング
ownership|Rooms by player|玩家房间排名|Комнаты игроков|プレイヤー別の部屋数
distribution|Room distribution|房间分布|Карта владений|部屋の分布
territoryNote|Only owned rooms count toward rank. Equal totals share a rank. Select a player or a map cell to see their rooms.|按主房数量排名，同数并列，外矿单列。点击玩家或地图格子查看房间分布。|Учитываются только владения. При равенстве место общее. Выберите игрока или клетку карты.|所有部屋数が同じ場合は同順位。プレイヤーかマップを選択すると分布を表示します。
player|Player|玩家|Игрок|プレイヤー
you|You|我|Вы|自分
myRank|My rank|我的排名|Моё место|自分の順位
myDamage|My damage|我的伤害|Мой урон|自分のダメージ
myActivity|My conflicts|我的交战|Мои бои|自分の戦闘
involved|Related rooms|相关房间|Связанные комнаты|関連する部屋
damageRank|Damage rank|伤害排名|Место по урону|ダメージ順位
activityNote|Includes rooms where you dealt damage and clashes in your owned or reserved rooms. Rank uses your damage only.|统计自己造成伤害的房间及主房和预订外矿的交战。排名仅按自己造成的伤害计算。|Ваш урон и бои в ваших и зарезервированных комнатах. Место по личному урону.|自分が攻撃した部屋と所有・予約した部屋の戦闘を含みます。順位は自分のダメージのみで計算します。
cacheTime|Snapshot lifetime|快照有效期|Срок действия данных|キャッシュ有効期間
cacheHint|Remembered accounts reuse local snapshots including financial data. Refresh manually anytime. Keep the last snapshot on network failure.|记住登录后可跨次启动复用本地快照，含账单视图。到期自动更新，可随时手动刷新。断网时保留上次快照。|До истечения срока доступны локальные данные и ручное обновление. При сбое остаётся последний снимок.|有効期間中はローカルデータを使用し、手動更新も可能です。通信失敗時は前回のデータを表示します。
memoryOnly|Session only|仅本次会话|Только в сеансе|セッションのみ
ranking|Damage ranking|房间伤害榜|Урон по комнатам|ダメージ順位
multi|Multiple players|多人造成伤害|Несколько игроков|複数プレイヤー
find|Room or player|房间或玩家|Комната или игрок|部屋・プレイヤー
players|Contributors|伤害贡献者|Игроки|プレイヤー
damage|PvP damage|累计伤害|Урон PvP|累計ダメージ
recent|Last clash|最近交战|Последний бой|直近の戦闘
replay|Replay|回放|Повтор|リプレイ
ago|ticks ago|tick 前|тиков назад|tick 前
heat|Conflict map|冲突分布|Карта боёв|戦闘分布
low|Low|低|Мин.|低
high|High|高|Макс.|高
scanned|Scanned|已扫描|Проверено|調査済み
hot|Combat rooms|交战房间|Комнат в бою|戦闘部屋
peak|Peak damage|最高单房伤害|Макс. урон|最大ダメージ
battleNote|Room names open live play. Select a time to replay the last reported PvP tick. Damage alone does not establish sides or winners.|点击房间名查看实况，点击最近交战回放对应 tick。按房间汇总伤害，无法推断敌我与胜负。|Название открывает комнату, время — повтор последнего боя. Урон не определяет победителя.|部屋名で実況、時刻で直近の戦闘を再生。ダメージだけでは勝敗を判定できません。
buy|Purchases|采购支出|Покупки|購入
sell|Sales|销售收入|Продажи|売上
other|Other|其他|Прочее|その他
net|Net cash flow|现金净额|Баланс|純収支
margin|Est. craft margin|加工毛利估算|Прибыль от крафта|加工粗利の推定
daily|Daily volume|每日成交|По дням|日別取引
history|Daily breakdown|每日收支|Дневной отчёт|日別明細
top|Top resources|物资前三名|Лучшие ресурсы|資源トップ3
profit|Net proceeds|售出净收益|Чистый доход|販売純収入
qty|Units sold|销量|Продано|販売数量
resource|Resource|资源|Ресурс|資源
performance|By resource|品种表现|По ресурсам|資源別
orders|Transactions|交易流水|Транзакции|取引履歴
date|Date|日期|Дата|日付
direction|Direction|方向|Тип|種類
quantity|Quantity|数量|Кол-во|数量
price|Price|单价|Цена|単価
change|Cash flow|账户变动|Изменение|増減
freight|Freight|运费|Доставка|送料
cost|Inputs|原料及生产|Сырьё|材料費
unit|Per unit|单位收益|За шт.|単位収益
product|Crafted|加工品|Продукты|加工品
raw|Raw & other|原料及其他|Сырьё|原料など
today|Today|今天|Сегодня|今日
partial|Partial history. Refresh to continue backfilling.|正在分批回填历史，可刷新继续。|Часть истории. Обновите для загрузки.|一部履歴のみ。更新で続きを取得。
missing|Some prices unavailable|部分价格缺失|Не все цены доступны|一部の価格なし
average|Market average|市场均价|Средняя цена|市場平均
purchase|Purchase + freight|采购含运费|Закупка с доставкой|購入と送料
method|Shard transactions only. Craft costs use seven-day weighted purchases or market averages plus energy and freight. Raw sales deduct freight only. Missing values stay blank and are excluded from net rankings.|仅统计所选分片的交易。加工品按前 7 天采购加权价或行情估原料，加生产用能和运费。原料仅扣运费，成本不明时不计入净收益排名。|Сделки шарда. Для крафта учтены закупки за 7 дней или рынок, энергия и доставка. Для сырья только доставка. Неполные суммы исключены из рейтинга.|シャード別。加工原価は7日間の加重購入価格または市場平均に生産エネルギーと送料を加算。原料は送料のみ。欠損は純収入順位から除外。
licenses|Third-party notices|第三方许可|Сторонние лицензии|サードパーティーのライセンス
notice|Unofficial companion for Screeps World|非官方 Screeps World 客户端|Неофициальный клиент Screeps World|非公式 Screeps World クライアント
chat|Messages|私信|Сообщения|メッセージ
findPlayer|Exact player name|输入完整玩家名|Точное имя игрока|プレイヤー名を入力
newChat|Start a conversation|发起会话|Начать диалог|会話を開始
unread|Unread|未读|Не прочитано|未読
firstMessage|Send the first message|发送第一条消息|Отправьте первое сообщение|最初のメッセージを送信
messageHint|Write a message in Markdown…|输入消息，支持 Markdown…|Напишите сообщение в Markdown…|メッセージを入力（Markdown 対応）…
compose|Message|消息正文|Текст сообщения|メッセージ本文
image|Image|图片|Изображение|画像
editMessage|Edit|编辑|Править|編集
previewMessage|Preview|预览|Просмотр|プレビュー
send|Send|发送|Отправить|送信
lineBreak|Shift + Enter for a new line|Shift + Enter 换行|Shift + Enter для новой строки|Shift + Enter で改行
mailSync|Account inbox · refreshes every 30 s|账号私信 · 每 30 秒刷新|Личные сообщения · обновление каждые 30 с|アカウント共通 · 30 秒ごとに更新
demoChat|Demo · messages stay here|演示模式 · 消息仅在本地显示|Демо · сообщения остаются здесь|デモ · 実際には送信されません
notFound|Enter another player's exact name.|请输入其他玩家的完整名称。|Укажите точное имя другого игрока.|他のプレイヤーの名前を正確に入力してください。
chatPermission|Messages unavailable. Check your token permissions for user/messages and user/find.|私信不可用，请检查令牌的 user/messages 和 user/find 权限。|Сообщения недоступны. Проверьте разрешения токена для user/messages и user/find.|メッセージを利用できません。トークンの user/messages と user/find の権限を確認してください。
sendUnknown|Delivery unconfirmed. Refresh the conversation before trying again.|无法确认是否送达，请先刷新会话再决定是否重发。|Доставка не подтверждена. Обновите диалог перед повтором.|送信を確認できません。再送の前に会話を更新してください。
sendKey|Send message with|发送私信快捷键|Клавиши отправки|送信キー
keyHint|Shift + Enter always inserts a new line.|Shift + Enter 始终换行。|Shift + Enter всегда вставляет новую строку.|Shift + Enter で常に改行します。
about|About|关于|О приложении|このアプリについて
checkUpdate|Check for updates|检查更新|Проверить обновления|更新を確認
checking|Checking GitHub…|正在检查 GitHub…|Проверяем GitHub…|GitHub を確認中…
currentVersion|You're up to date.|已是最新版本。|Установлена последняя версия.|最新バージョンです。
newVersion|Download|下载新版本|Скачать|ダウンロード
checkHint|Check GitHub Releases for a newer version.|从 GitHub Releases 检查新版本。|Проверить новую версию на GitHub Releases.|GitHub Releases で新しいバージョンを確認します。
updateFailed|Unable to check GitHub. Try again later.|暂时无法连接 GitHub，请稍后重试。|Не удалось проверить GitHub. Повторите позже.|GitHub に接続できません。後でもう一度お試しください。
before|Previous|上一页|Назад|前へ
after|Next|下一页|Далее|次へ
bought|Units bought|买入量|Куплено|購入数
time|Time|成交时间|Время|時刻
filter|Resource or room|资源或房间|Ресурс или комната|資源・部屋
cacheError|Local data unavailable. Check free space.|本地数据不可用，请检查磁盘空间。|Локальный архив недоступен.|ローカル履歴を利用できません。
remember|Remember me|记住登录状态|Запомнить меня|ログイン状態を保存
rememberHint|Stored in Windows Credential Manager for this user.|令牌保存在当前用户的 Windows 凭据管理器中。|Токен хранится в диспетчере учётных данных Windows.|現在のユーザーの Windows 資格情報に保存します。
restoring|Restoring session…|正在恢复登录…|Восстановление сеанса…|ログインを復元中…
restoreFailed|Could not restore the previous session.|上次登录暂时无法恢复。|Не удалось восстановить сеанс.|ログインを復元できません。
forget|Forget saved login|清除已保存的登录|Удалить сохранённый вход|保存したログインを消去
browser|Could not open the browser. Copy the address below.|无法打开默认浏览器，请复制下方地址。|Не удалось открыть браузер. Скопируйте ссылку.|ブラウザーを開けません。下のアドレスをコピーしてください。
vault|Windows Credential Manager is unavailable. Check Windows settings or try a session without saving.|无法访问 Windows 凭据管理器，请检查系统设置，或尝试不保存登录。|Проверьте доступ к диспетчеру учётных данных Windows.|Windows 資格情報マネージャーの設定を確認してください。
workspace|Workspace|工作区|Рабочая область|ワークスペース
appearance|Appearance|外观|Оформление|外観
visual|Visual style|视觉风格|Стиль|スタイル
mode|Color mode|颜色模式|Цветовой режим|カラーモード
modeHint|Choose light, dark or match Windows.|使用浅色或深色模式，或跟随系统设置。|Светлый, тёмный или системный режим.|ライト、ダーク、またはシステムに合わせます。
palette|Theme|主题|Тема|テーマ
paletteHint|Choose a preset, then adjust colors and type.|先选择一个预设，再调整颜色和字体。|Выберите тему и настройте цвета и шрифт.|プリセットから色とフォントを調整します。
accent|Accent|强调色|Акцент|アクセント
accentHint|Highlights and selected controls|高亮显示和选中控件的颜色|Цвет выделения и элементов|選択中の項目やボタンの色
bg|Background|背景|Фон|背景
bgHint|Main window and panel surfaces|应用内容与面板的背景色|Фон окна и панелей|画面とパネルの背景色
fg|Foreground|前景|Текст|前景
fgHint|Primary text and icons|主要文本与图标颜色|Основной текст и значки|主な文字とアイコン
reset|Restore defaults|重置为默认设置|Сбросить|初期設定に戻す
motion|Interface animations|界面动效|Анимации|アニメーション
motionHint|Animate panels and controls when your system allows.|切换面板和控件时使用动效，尊重系统的减弱动画设置。|Анимация панелей с учётом системных настроек.|システムの視差効果設定に従います。
appearanceHint|Customize the colors and typography of Atlas.|选择应用的颜色和字体。|Настройте цвета и шрифты Atlas.|色とフォントを設定します。
saved|Saved|已保存|Сохранено|保存済み
hide|Hide token|隐藏令牌|Скрыть токен|トークンを隠す
show|Show token|显示令牌|Показать токен|トークンを表示
minimize|Minimize|最小化|Свернуть|最小化
maximize|Maximize or restore|最大化或还原|Развернуть или восстановить|最大化・元に戻す
close|Close|关闭|Закрыть|閉じる
collapse|Toggle sidebar|切换侧栏|Боковая панель|サイドバーの切り替え
keyboard|Keyboard shortcuts|键盘快捷键|Горячие клавиши|キーボードショートカット
liveAccount|Connected|已连接|Подключено|接続済み
localOnly|Session only|仅本次会话|До выхода|セッションのみ
allRooms|All rooms|全部房间|Все комнаты|全部屋
lastDay|24h view|过去 24 小时|За 24 ч|過去 24 時間
details|Details|明细|Подробности|詳細
save|Save|保存|Сохранить|保存
retry|Retry|重试|Повторить|再試行
cache|Snapshot|快照|Снимок|スナップショット`.split('\n').map(row=>{
  const [key,...values]=row.split('|')
  return [key,values]
}))
let index=0
export function setLocale(lang){
  index=Math.max(0,Object.keys(languages).indexOf(lang))
  document.documentElement.lang=Object.keys(languages)[index]
}
export const t=key=>messages[key]?.[index]||key
