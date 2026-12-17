export const languages={'en':'English','zh-CN':'简体中文','ru':'Русский','ja':'日本語'}
export const messages=Object.fromEntries(`overview|Overview|帝国概览|Обзор|帝国概要
conflicts|Conflict radar|热门战区|Сражения|戦闘マップ
market|Market|市场与收支|Рынок|マーケット
settings|Preferences|偏好设置|Настройки|設定
system|System|跟随系统|Системная|システム
dark|Dark|深色|Тёмная|ダーク
light|Light|浅色|Светлая|ライト
theme|Appearance|外观|Оформление|外観
language|Language|语言|Язык|言語
font|Font family|界面字体|Шрифт|フォント
custom|Installed font name|本机已安装的字体名称|Название локального шрифта|インストール済みフォント名
size|Text scale|界面缩放|Масштаб|表示倍率
shard|Shard|分片|Шард|シャード
account|Account|账号|Аккаунт|アカウント
signout|Disconnect|断开连接|Отключить|ログアウト
connect|Connect account|连接账号|Подключить аккаунт|アカウントを接続
tag|Connect to Screeps|连接 Screeps|Ваша панель Screeps World|Screeps World ダッシュボード
guide|Create a dedicated auth token on Screeps to connect your account.|在 Screeps 官网创建专用授权令牌，连接你的游戏账号。|Создайте отдельный токен в Screeps для подключения аккаунта.|Screeps 公式サイトで専用の認証トークンを作成します。
getToken|Get token|获取令牌|Создать токен в Screeps|公式サイトでトークンを作成
pasteToken|Paste your token|粘贴授权令牌|Вставьте токен|トークンを貼り付け
token|Auth token|授权令牌|Токен|認証トークン
preview|Try a sample empire|体验示例帝国|Демо-империя|サンプルを見る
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
outposts|Reserved rooms|预订外矿|Резервированные комнаты|予約済みの部屋
extra|Optional rooms for this shard, separated by commas. Only your reservations count.|选填当前分片的外矿，用逗号分隔。只计入你已预订的房间。|Через запятую, только ваши резервации на этом шарде.|このシャードで予約した部屋をカンマ区切りで指定します。
all|All|全部|Все|すべて
empty|No records|暂无记录|Нет данных|データなし
emptyShard|No owned rooms on this shard. Try another shard or explore the conflict radar.|这个分片没有主房，可以切换分片或查看战区。|Нет своих комнат. Смените шард или откройте сражения.|所有する部屋がありません。別のシャードを選択してください。
live|Live room|房间实况|Комната|ルーム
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
previewRoom|Select a row to inspect a room. ↗ opens the live room. Stored energy combines storage and terminal.|点击行查看地图，↗ 打开实况。两仓能量合计 Storage 和 Terminal。|Выберите строку для просмотра. ↗ открывает комнату. Запас включает склад и терминал.|行を選択して地図を表示。↗ で実況。貯蔵量は倉庫とターミナルの合計。
skipped|Skipped|未计入|Пропущено|除外
credits|Account credits|账户余额|Кредиты|クレジット
power|Power processed|已处理 Power|Обработано Power|処理 Power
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
plan|Export plans|出口排产|Планы экспорта|出荷計画
jobs|Read optional export plans from Memory.atlas.production|读取可选的 Memory.atlas.production 出口排产|Читать планы из Memory.atlas.production|Memory.atlas.production の出荷計画を取得
planned|Planned quantities are excluded from sales.|计划数量不计入成交。|Планы не входят в продажи.|予定数量は売上に含まれません。
licenses|Third-party notices|第三方许可|Сторонние лицензии|サードパーティーのライセンス
notice|Unofficial read-only client|非官方 · 只读客户端|Неофициальный клиент для чтения|非公式・読み取り専用
before|Previous|上一页|Назад|前へ
after|Next|下一页|Далее|次へ
bought|Units bought|买入量|Куплено|購入数
time|Time|成交时间|Время|時刻
filter|Resource or room|资源或房间|Ресурс или комната|資源・部屋
keep|Keep ledger on this device|在本机保留账单|Хранить операции на устройстве|取引履歴を端末に保存
keepHint|Stores 37 days of transactions and prices for this shard. Turn off and save to erase.|保留该分片近 37 天的账单和价格。关闭并保存即可清除。|Операции и цены за 37 дней. Отключите и сохраните для удаления.|このシャードの37日分の取引と価格を保存。解除して保存すると削除。
cacheError|Local ledger unavailable. Check free space.|本地账本不可用，请检查磁盘空间。|Локальный архив недоступен.|ローカル履歴を利用できません。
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
export const fill=html=>html.replace(/~([A-Za-z]+)~/g,(_,k)=>t(k))
