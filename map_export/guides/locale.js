// Localize interface text only. Authored guide text is selected by field.
const Locale = (() => {
  const preferences = navigator.languages?.length ? navigator.languages : [navigator.language];
  const automatic = preferences.map(tag => tag?.toLowerCase().split('-')[0])
    .find(tag => tag === 'zh' || tag === 'en') || 'en';
  const storageKey = 'monomoon.language';
  const modes = ['auto', 'zh', 'en'];
  const urlMode = new URL(location.href).searchParams.get('lang');
  let stored;
  try { stored = localStorage.getItem(storageKey); } catch {}
  const mode = modes.includes(urlMode) ? urlMode : modes.includes(stored) ? stored : 'auto';
  const language = mode === 'auto' ? automatic : mode;
  const english = language === 'en';
  document.documentElement.lang = english ? 'en' : 'zh-CN';
  const translations = {
    "MONOMOON · 实机交互地图": "MONOMOON · Interactive Map",
    "MONOMOON · 书页图鉴": "MONOMOON · Book Pages",
    "正在加载地图…": "Loading map…",
    "书页图鉴": "Book Pages",
    "结局向导": "Ending guide",
    "探索向导": "Explore",
    "返回": "Back",
    "切换到结局向导": "Switch to the ending guide",
    "返回探索向导": "Back to exploration",
    "严重剧透提示": "Major spoilers ahead",
    "结局向导会直接显示结局数量、解锁顺序和达成条件。确定要查看吗？": "This guide reveals how many endings there are, their order and how to unlock them. Continue?",
    "继续探索": "Keep exploring",
    "确认查看剧透": "Show spoilers",
    "选择结局": "Choose an ending",
    "选择目标": "Choose a goal",
    "地图设置": "Map settings",
    "展开": "Expand",
    "折叠": "Collapse",
    "半径": "Radius",
    "搜索标记": "Search markers",
    "搜索标记名称或房间坐标": "Search by marker name or room coordinates",
    "未找到匹配的标记": "No matching markers",
    "标记图层": "Marker layers",
    "地图视图": "Map view",
    "操作帮助": "Controls",
    "🌙 月亮照明": "🌙 Moonlight",
    "开启后光圈跟随鼠标；点击可钉住，再点月亮取消": "The light follows your pointer. Click to pin it, then click the moon to release it.",
    "照亮半径": "Light radius",
    "开启月亮后光圈跟随鼠标；点击可钉住，再点月亮取消": "With moonlight on, the light follows your pointer. Click to pin it, then click the moon to release it.",
    "房间网格": "Room grid",
    "区块标签": "Region labels",
    "底图": "Base map",
    "原色（夜景）": "Night",
    "月亮照明": "Moonlit",
    "复位视图": "Reset view",
    "传送连线": "Travel connections",
    "攻略路径": "Guide paths",
    "＋ 绘制路径": "＋ Draw path",
    "显示并定位路径": "Show and locate path",
    "编辑路径": "Edit path",
    "路径颜色": "Path color",
    "节点评论": "Node comments",
    "插入引用后将超过 2000 字符，请先缩短评论。": "This reference would exceed 2,000 characters. Shorten the comment first.",
    "选择节点": "Select a node",
    "评论（中文）": "Comment (Chinese)",
    "评论（英文）": "Comment (English)",
    "清空两栏可移除评论。修改会在发布路径后生效。": "Clear both fields to remove a comment. Changes take effect when you publish the path.",
    "应用评论": "Apply comments",
    "点击编号编辑评论，再点「节点评论」继续绘制。": "Select a number to edit comments. Press Node comments again to resume drawing.",
    "撤销": "Undo",
    "另起一段": "New line",
    "完成": "Finish",
    "发布路径": "Publish path",
    "继续绘制": "Keep drawing",
    "删除路径": "Delete path",
    "删除": "Delete",
    "确认删除": "Confirm deletion",
    "将删除这条路径的所有折线。此操作无法撤销。": "This will delete all lines in this path. This action cannot be undone.",
    "放弃本次路径修改？": "Discard your changes to this path?",
    "请填写路径名称。": "Enter a path name.",
    "路径格式无效，请检查名称和折线节点。": "Invalid path. Check the name and line points.",
    "全选": "Show all",
    "全不选": "Hide all",
    "＋ 新增自定义点位": "＋ Add custom marker",
    "标记名称": "Marker names",
    "滚轮缩放 · 拖拽平移 · 双击放大": "Scroll to zoom · Drag to pan · Double-click to zoom in",
    "月亮": "Moon",
    "标记名": "Marker names",
    "复位": "Reset",
    "缩放": "Zoom",
    "新增自定义点位": "New custom marker",
    "在地图上重新选点": "Choose a new position",
    "名称": "Name",
    "名称（中文）": "Name (Chinese)",
    "名称（英文）": "Name (English)",
    "发布点位": "Publish marker",
    "取消": "Cancel",
    "删除点位": "Delete marker",
    "关闭标记气泡": "Close marker",
    "编辑点位": "Edit marker",
    "主大陆": "Mainland",
    "（原位）": " (original position)",
    "原位置": "Original position",
    "自定义点位": "Custom markers",
    "作者自定义点位": "Custom marker",
    "房间": "Room",
    "房间内": "Room offset",
    "格": "tiles",
    "红月大光可点燃": "Ignite with the red moon’s bright light",
    "黑暗区域": "Dark area",
    "空白区域": "Empty area",
    "🌙 已钉住": "🌙 Pinned",
    "🌙 跟随鼠标": "🌙 Following pointer",
    "取消选点": "Cancel placement",
    "点击地图房间选择位置，Esc 取消。": "Click inside a room to place the marker. Press Esc to cancel.",
    "此处为空白区域，请点击房间内的位置。": "Click inside a room to choose a position.",
    "编辑自定义点位": "Edit custom marker",
    "保存修改": "Save changes",
    "请填写点位名称。": "Enter a marker name.",
    "数量": "Count",
    "未找到 markers.js": "Could not load markers.js",
    "揭晓页名": "Reveal page title",
    "书页目录": "Contents",
    "书页缩略图目录": "Book page thumbnails",
    "书页插图": "Page illustration",
    "上一页": "Previous page",
    "下一页": "Next page",
    "书页光照": "Page lighting",
    "无光": "Unlit",
    "关闭照明": "Turn off lighting",
    "月光": "Moonlight",
    "月光 · 移动照明": "Moonlight · Move the light",
    "红月": "Red moon",
    "红月 · 移动照明": "Red moon · Move the light",
    "互动地图": "Interactive map",
    "本页解析": "Page notes",
    "初始持有": "Starting page",
    "右页": "Right page",
    "左页": "Left page",
    "地图拾取点": "Show pickup on map",
    "地图总览": "World map",
    "剧透内容": "Reveal spoiler",
    "（引用的标记不可用）": "(Referenced marker unavailable)",
    "本页尚无解析。": "No notes for this page yet.",
    "一级 · 无剧透提示": "Level 1 · Spoiler-free hint",
    "尚无提示。": "No hint yet.",
    "查看二级攻略（含剧透）": "View level 2 walkthrough (spoilers)",
    "二级攻略": "Level 2 walkthrough",
    "关闭": "Close",
    "图片解码失败": "Could not decode the image",
    "书页解析": "Page notes",
    "一级提示 · 只写观察线索，不透露所需能力、答案或剧情": "Level 1 hint · Give clues without revealing abilities, solutions or story details",
    "二级攻略 · 完整流程": "Level 2 walkthrough · Full solution",
    "草稿已保存在此浏览器": "Draft saved in this browser",
    "草稿仅保留在当前编辑框，请在关闭前发布或复制。": "Draft is only in this editor. Publish or copy it before closing.",
    "文字": "text",
    "引用书页": "Link a book page",
    "引用书页…": "Link a book page…",
    "引用地图标记": "Link a map marker",
    "引用标记…": "Link a marker…",
    "插图": "Illustration",
    "添加图片失败：": "Could not add image: ",
    "加粗": "Bold",
    "剧透遮罩": "Spoiler",
    "插入图片": "Insert image",
    "发布": "Publish",
    "预览": "Preview",
    "放弃草稿": "Discard draft",
    "放弃此条目的本机草稿？": "Discard the local draft for this entry?",
    "已恢复本机草稿": "Local draft restored",
    "发布后读者可见。发布空白内容可撤下本条。": "Publish to make changes visible to readers. Publish all fields empty to remove the entry.",
    "编辑并发布": "Edit and publish",
    "请通过本机作者入口发布": "Use the local editor to publish",
    "发布服务暂不可用": "Publishing service unavailable",
    "导出只读发行版（ZIP）": "Export read-only site (ZIP)",
    "下水道": "Sewers",
    "雪原": "Snowfield",
    "天空塔": "Sky Tower",
    "水厂": "Waterworks",
    "其他": "Other",
    "海岸/沙漠": "Coast / Desert",
    "雾林": "Fog Forest",
    "洞穴": "Caves",
    "神龛": "Shrine",
    "深渊": "Abyss",
    "雕像区": "Statue Area",
    "墓穴": "Catacombs",
    "森林": "Forest",
    "林间空地": "Glade",
    "城堡": "Castle",
    "工坊": "Workshop",
    "巢穴": "Den",
    "城市": "City",
    "沼泽": "Swamp",
    "雾林/森林": "Fog Forest / Forest",
    "城堡/其他": "Castle / Other",
    "存档点（检查点）": "Checkpoints",
    "光球（宝石）": "Orbs",
    "奖杯": "Trophy",
    "书页": "Book page",
    "金色羽毛": "Golden quill",
    "关键道具": "Key items",
    "传送门画": "Portal painting",
    "祭坛与圣所": "Altars and sanctuaries",
    "石柱与火柱": "Pillars and braziers",
    "谜题机关": "Puzzle mechanisms",
    "可破坏场景": "Breakable terrain",
    "传送门画 · 城镇": "Portal painting · Town",
    "传送门画 · 墓穴": "Portal painting · Catacombs",
    "传送门画 · 天空": "Portal painting · Sky",
    "传送门画 · 实验室": "Portal painting · Laboratory",
    "传送门画 · 悬崖": "Portal painting · Cliffs",
    "传送门画 · 森林": "Portal painting · Forest",
    "传送门画 · 沼泽": "Portal painting · Swamp",
    "传送门画 · 海岸": "Portal painting · Coast",
    "传送门画 · 雪原": "Portal painting · Snowfield",
    "兔星座望远镜": "Rabbit constellation telescope",
    "压力板": "Pressure plate",
    "可燃荆棘": "Flammable thorns",
    "可破坏砖块": "Breakable bricks",
    "土层": "Soil",
    "地符文祭坛": "Earth rune altar",
    "城堡墙体": "Castle wall",
    "城市墙体": "City wall",
    "塔尖竖琴机关": "Spire harp mechanism",
    "墓穴墙体": "Catacomb wall",
    "墓穴祭坛床": "Catacomb altar bed",
    "天空圣所": "Sky sanctuary",
    "天空塔墙体": "Sky Tower wall",
    "存档点": "Checkpoint",
    "平台锁定压力板": "Platform lock plate",
    "旋律符文喷泉": "Melody rune fountain",
    "水厂墙体": "Waterworks wall",
    "沼泽地形": "Swamp terrain",
    "深层墓穴墙体": "Deep catacomb wall",
    "滑块机关": "Sliding block puzzle",
    "狼星座望远镜": "Wolf constellation telescope",
    "猫头鹰星座望远镜": "Owl constellation telescope",
    "知识石柱": "Pillar of knowledge",
    "神龛入口": "Shrine entrance",
    "神龛地板门": "Shrine floor gate",
    "管道阀门": "Pipe valve",
    "红月火柱": "Red moon brazier",
    "绿魔法网格": "Green magic grid",
    "蓝魔法网格": "Blue magic grid",
    "黄魔法网格": "Yellow magic grid",
    "草地": "Grass",
    "道具 · 乐器": "Item · Instrument",
    "道具 · 书": "Item · Book",
    "道具 · 地图": "Item · Map",
    "道具 · 标记": "Item · Markers",
    "道具 · 海螺": "Item · Conch",
    "门控压力板": "Gate pressure plate",
    "雪层": "Snow",
    "鱼星座望远镜": "Fish constellation telescope",
    "护身符": "Amulet",
    "果实": "Fruit",
    "沙漏": "Hourglass",
    "红": "Red",
    "绿": "Green",
    "蓝": "Blue",
    "黄": "Yellow",
    "镜子": "Mirror",
    "魔杖": "Wand",
    "光球": "Orb",
    "红色光球": "Red orbs",
    "绿色光球": "Green orbs",
    "蓝色光球": "Blue orbs",
    "黄色光球": "Yellow orbs",
    "扉页": "Title Page",
    "月亮融合仪式": "Moon Fusion Ritual",
    "星座的位置": "Constellation Locations",
    "城堡内部": "Castle Interior",
    "王座": "The Throne",
    "城堡动力装置": "Castle Power Mechanism",
    "猫头鹰星座": "The Owl Constellation",
    "画布的用法": "Using the Canvas",
    "画布通往的区域": "Canvas Destinations",
    "水厂管道图": "Waterworks Pipe Map",
    "水轮": "Waterwheel",
    "存档点机关": "Checkpoint Mechanism",
    "工程师之塔": "Engineer's Tower",
    "巢穴生物": "Creatures of the Den",
    "沼泽生物": "Creatures of the Swamp",
    "滑行": "Sliding",
    "魔法网格": "Magic Grid",
    "水龙的魔法网格": "Water Dragon's Magic Grid",
    "水龙谜题": "Water Dragon Puzzle",
    "地龙的魔法网格": "Earth Dragon's Magic Grid",
    "地龙谜题": "Earth Dragon Puzzle",
    "天龙的魔法网格": "Sky Dragon's Magic Grid",
    "天龙谜题": "Sky Dragon Puzzle",
    "宝箱与门": "The Chest and the Door",
    "宝箱与斥力石": "The Chest and the Repulsion Stone",
    "宝箱与仪式之床": "The Chest and the Ritual Bed",
    "宝箱与钻石墙": "The Chest and the Diamond Wall",
    "遗迹纹章": "Emblems of the Ruins",
    "终章谜语": "The Final Riddle",
    "遗物": "Relics",
    "水厂的五个阀门会改变游戏内管道图的流向。此处展示导出的底图。": "The five waterworks valves change the flow shown in the game. This illustration shows the base map.",
    "游戏内会在底图上叠加动画，开启的宝箱会记入存档。此处展示导出的底图。": "In the game this page is animated and records the chests you have opened. This illustration shows the base image.",
    "游戏内会按旋律、地符文和书中宝箱的进度点亮谜语图标。此处展示初始底图。": "In the game, the riddle symbols light up as you find melodies, earth runes and book chests. This illustration shows their initial state.",
    "仅本机作者页面可以发布": "Publish from the local editor.",
    "未知操作": "Unknown operation.",
    "内容过大，请缩小图片或缩短正文": "Reduce the image size or shorten the text.",
    "需要 PNG 图片": "A PNG image is required.",
    "点位格式无效": "Invalid marker format.",
    "请选择已有的自定义点位": "Select an existing custom marker.",
    "此点位的攻略已有新版，请刷新后再确认删除。": "This guide has changed. Refresh before confirming deletion.",
    "请选择地图内的房间并填写点位名称": "Choose a room on the map and enter a marker name.",
    "目标或内容字段无效": "Invalid target or content fields.",
    "每栏最多 60000 字符": "Each field is limited to 60,000 characters.",
    "此条目已有新版。请复制当前改动，刷新后合并。": "This entry has changed. Copy your edits, refresh and merge them.",
    "发布内容格式无效": "Invalid content format.",
    "无法写入攻略文件，请检查目录与写入权限": "Could not write the guides file. Check directory permissions."
  };
  function t(source) {
    return english && Object.hasOwn(translations, source) ? translations[source] : source;
  }
  function page(number) {
    return english ? 'Page ' + number : '第 ' + number + ' 页';
  }
  function markerName(name) {
    if (!english) return name;
    const book = /^书页 · 第 (\d+) 页$/.exec(name);
    if (book) return page(book[1]);
    const numbered = /^(.*?)((?: #\d+)+)$/.exec(name);
    return numbered ? t(numbered[1]) + numbered[2] : t(name);
  }
  function field(record, key) {
    const first = english ? key + 'En' : key;
    return record[first] || record[english ? key : key + 'En'] || '';
  }
  // The script runs after the static page markup and before dynamic controls are built.
  if (english) {
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      const label = node.data.trim();
      if (label && Object.hasOwn(translations, label)) node.data = node.data.replace(label, t(label));
    }
    for (const element of document.querySelectorAll('[aria-label], [title]')) {
      for (const attr of ['aria-label', 'title']) {
        if (element.hasAttribute(attr)) element.setAttribute(attr, t(element.getAttribute(attr)));
      }
    }
    document.title = t(document.title);
  }
  const picker = document.getElementById('languagePicker');
  picker.setAttribute('aria-label', english ? 'Display language' : '显示语言');
  picker.add(new Option(english ? 'Browser default' : '跟随浏览器', 'auto'));
  picker.add(new Option('简体中文', 'zh'));
  picker.add(new Option('English', 'en'));
  picker.value = mode;
  picker.onchange = () => {
    const next = picker.value;
    const url = new URL(location.href);
    try {
      localStorage.setItem(storageKey, next);
      url.searchParams.delete('lang');
      if (location.protocol === 'file:') url.searchParams.set('lang', next);
    } catch { url.searchParams.set('lang', next); }
    if (url.href === location.href) location.reload();
    else location.replace(url.href);
  };
  function link(path) {
    if (urlMode === null && location.protocol !== 'file:') return path;
    const url = new URL(path, location.href);
    url.searchParams.set('lang', mode);
    return url.href;
  }
  return {english, language, t, page, markerName, field, link};
})();
