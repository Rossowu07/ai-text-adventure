// 靜態遊戲資料層（唯讀常數：供 engine.js 讀取，修改主邏輯時無須重寫本檔）

const ELEMENT_META = {
  water: { label: "水", climate: "行雲流水", icon: "💧", desc: "水屬性成語威能提升 50%" },
  fire: { label: "火", climate: "烈火燎原", icon: "🔥", desc: "火屬性成語威能提升 50%" },
  wood: { label: "木", climate: "生機盎然", icon: "🌿", desc: "木屬性成語威能提升 50%" },
  metal: { label: "金", climate: "劍氣凌霄", icon: "⚔️", desc: "金屬性成語威能提升 50%" },
  earth: { label: "土", climate: "穩如泰山", icon: "⛰️", desc: "土屬性成語威能提升 50%" }
};

const ALL_IDIOMS = [
  // 水
  { word: "行雲流水", element: "water" },
  { word: "水落石出", element: "water" },
  { word: "滴水穿石", element: "water" },
  { word: "如魚得水", element: "water" },
  { word: "海闊天空", element: "water" },
  { word: "波瀾壯闊", element: "water" },
  { word: "驚濤駭浪", element: "water" },
  { word: "順水推舟", element: "water" },
  // 火
  { word: "如火如荼", element: "fire" },
  { word: "星火燎原", element: "fire" },
  { word: "浴火重生", element: "fire" },
  { word: "爐火純青", element: "fire" },
  { word: "電光火石", element: "fire" },
  { word: "烽火連天", element: "fire" },
  { word: "赴湯蹈火", element: "fire" },
  { word: "燈火輝煌", element: "fire" },
  // 木
  { word: "生機勃勃", element: "wood" },
  { word: "枯木逢春", element: "wood" },
  { word: "移花接木", element: "wood" },
  { word: "鐵樹開花", element: "wood" },
  { word: "萬象更新", element: "wood" },
  { word: "百年樹人", element: "wood" },
  { word: "勢如破竹", element: "wood" },
  { word: "柳暗花明", element: "wood" },
  // 金
  { word: "金石為開", element: "metal" },
  { word: "鐵血丹心", element: "metal" },
  { word: "刀光劍影", element: "metal" },
  { word: "銅牆鐵壁", element: "metal" },
  { word: "百鍊成鋼", element: "metal" },
  { word: "披荊斬棘", element: "metal" },
  { word: "銳不可當", element: "metal" },
  { word: "劍拔弩張", element: "metal" },
  // 土
  { word: "厚德載物", element: "earth" },
  { word: "天崩地裂", element: "earth" },
  { word: "穩如泰山", element: "earth" },
  { word: "頂天立地", element: "earth" },
  { word: "飛沙走石", element: "earth" },
  { word: "腳踏實地", element: "earth" },
  { word: "不動如山", element: "earth" },
  { word: "千鈞一髮", element: "earth" }
];

const EXTRA_GENERAL_IDIOMS = [
  { word: "臥虎藏龍", element: "wood" },
  { word: "風起雲湧", element: "water" },
  { word: "氣吞山河", element: "earth" },
  { word: "義薄雲天", element: "metal" },
  { word: "乘風破浪", element: "water" },
  { word: "百步穿楊", element: "metal" },
  { word: "深藏不露", element: "earth" },
  { word: "逢凶化吉", element: "wood" },
  { word: "力挽狂瀾", element: "water" },
  { word: "一舉成名", element: "fire" },
  { word: "一劍封喉", element: "metal" },
  { word: "勢均力敵", element: "earth" }
];

const GENERAL_IDIOMS_MAP = new Map();
ALL_IDIOMS.forEach(item => GENERAL_IDIOMS_MAP.set(item.word, item.element));
EXTRA_GENERAL_IDIOMS.forEach(item => GENERAL_IDIOMS_MAP.set(item.word, item.element));

const FILLER_CHARS = [
  "劍", "刀", "風", "雲", "雨", "雪", "山", "河", "月", "星",
  "心", "氣", "內", "力", "影", "魂", "竹", "林", "廟", "夜",
  "龍", "虎", "義", "俠", "道", "天", "地", "玄", "黃", "霜",
  "霧", "煙", "破", "斬", "守", "靜", "動", "明", "暗", "火",
  "水", "木", "金", "土", "石", "血", "丹", "青", "殘", "墨"
];

const FALLBACK_STORY = {
  scenes: {
    start: {
      title: "01｜血影荒廟・破瓦穿雨",
      text: "暴雨傾盆，你暫避於山道旁的破敗土地廟。火堆將熄之際，廟外傳來急促的馬蹄聲與刀劍出鞘的脆響。",
      image: "assets/scenes/start.jpg",
      choices: [
        { text: "運起輕功破窗而出，搶佔屋簷先機", next_scene: "roof_ambush" },
        { text: "屏息藏身神像後方，伺機觀察敵情", next_scene: "statue_stealth" }
      ]
    },
    roof_ambush: {
      title: "02｜雨夜飛簷激戰",
      text: "濕滑暗黑的屋脊瓦頂上，清冷殘月被黑雲籠罩，遠處雨幕中有刀光與雙鉤的冷藍寒芒。兩名血影堂殺手已撲面而來！前方竹林便是突圍之路。",
      image: "assets/scenes/roof_ambush.jpg",
      choices: [
        { text: "吞服金創藥止血，施展劍招強行破陣", next_scene: "bamboo_duel" }
      ]
    },
    statue_stealth: {
      title: "03｜神像暗格與密道",
      text: "殺手們破門搜查卻未發現你的蹤跡。神像後方有一條直通後山竹林的狹窄密道，隱約透出微弱的靈氣光芒。",
      image: "assets/scenes/statue_stealth.jpg",
      choices: [
        { text: "沿密道悄悄潛往竹林", next_scene: "bamboo_duel" }
      ]
    },
    bamboo_duel: {
      title: "04｜斷魂竹林・修羅霸刀",
      text: "狂風暴雨中傾折的翠竹，地面泥濘積水，修羅巨刀插地散發暗紅煞氣，壓迫感強烈。正是血影堂副堂主「鐵面修羅」當道攔路。",
      image: "assets/scenes/bamboo_duel.jpg",
      choices: [
        { text: "傾盡內力正面接招，拚死一搏", next_scene: "luoyang_tavern" }
      ]
    },
    luoyang_tavern: {
      title: "05｜洛陽酒樓・江湖奇遇",
      text: "斑駁古舊的酒樓闌珊燈火、翻倒的八仙桌、酒罈破碎酒液四濺，窗外霧氣迷濛。幾名地痞惡霸正圍毆一名落魄的說書人。",
      image: "assets/scenes/luoyang_tavern.jpg",
      choices: [
        { text: "出手懲戒惡霸，救下說書人", next_scene: "cliff_sanctuary" }
      ]
    },
    cliff_sanctuary: {
      title: "06｜懸崖劍塚・天風海雨",
      text: "峭壁之巔，殘劍如林，烏雲密佈帶有滾滾紫雷，天地蒼涼，石碑刻文透出微弱金光，宗師死局推演正式展開。",
      image: "assets/scenes/cliff_sanctuary.jpg",
      choices: [
        { text: "參悟石碑劍意，迎接周天玄陣", next_scene: "palace_sanctum" }
      ]
    },
    palace_sanctum: {
      title: "07｜周天禁宮・血影魔陣",
      text: "血影堂總舵地下深處的巨大石窟，中央佈滿九宮八卦血色陣圖，火盆幽綠，魔尊背影氣吞山河，迎向天地血決終極之戰。",
      image: "assets/scenes/palace_sanctum.jpg",
      choices: [
        { text: "凝神破陣，迎戰血影教主", next_scene: "jianghu_dawn" }
      ]
    },
    jianghu_dawn: {
      title: "08｜拂曉官道・風雲再起",
      text: "雨過天青，晨霧漸散。你成功帶著《玄天劍譜》殘頁甩開追兵，踏上通往洛陽城的官道，名揚江湖。",
      image: "assets/scenes/jianghu_dawn.jpg",
      choices: []
    },
    bounty_duan7: {
      title: "特別通緝｜採花蜂・段七",
      text: "此人乃黑道採花巨盜，身懷迷蹤步法與軟骨散。江面大霧瀰漫，段七踩著扁舟冷笑：「區區朝廷鷹犬，也敢阻大爺快活？」方陣已被寒江濃霧籠罩，速戰速決！",
      image: "assets/scenes/bounty_duan7.jpg",
      choices: [
        { text: "施展擒拿手，將其當場緝捕", next_scene: "bounty_capture" }
      ]
    },
    bounty_capture: {
      title: "通緝歸案｜六扇門正氣浩然",
      text: "連環殺招震碎其氣脈，段七癱軟跪地，被精鋼鎖鏈當場扣押。六扇門巡捕鳴鑼收隊，江南水道重獲安寧，懸賞賞額已解鎖歸入行囊。",
      image: "assets/scenes/bounty_capture.jpg",
      choices: [
        { text: "交付差事，返回江湖正道", next_scene: "start" }
      ]
    }
  },
  patrol_system: {
    title: "六扇門甲級巡查令狀",
    date: "今日懸賞",
    affix: {
      id: "cold_mist",
      name: "寒江霧鎖",
      desc: "江面水汽瀰漫，水系招式威能額外提升 50%；然濃霧遮蔽，方陣中隨機 4 格化為黑霧迷局。",
      water_buff: 0.5,
      mist_count: 4
    },
    tasks: [
      {
        id: "patrol_water",
        title: "【五行暗哨】水行貫脈",
        desc: "於任意戰鬥中施展 2 次水屬性成語招式。",
        type: "elem_water",
        target: 2,
        reward_desc: "內力恢復 30%，六扇門行囊補給"
      },
      {
        id: "patrol_tactical",
        title: "【氣機明察】心眼神意",
        desc: "於戰鬥中運用「心眼」或「絕學」戰術共 2 次。",
        type: "use_tactics",
        target: 2,
        reward_desc: "氣血恢復 40%，閱歷大增"
      },
      {
        id: "patrol_bounty",
        title: "【天字緝凶】擒拿段七",
        desc: "擊破特別通緝犯「採花蜂・段七」（敵方血量 90 HP，限時 60 秒極速格殺）。",
        type: "bounty_kill",
        target: 1,
        reward_desc: "破案印信一枚，解鎖終極犒賞"
      }
    ],
    final_reward: {
      title: "【六扇門甲級密匣】",
      desc: "集齊 3 枚緝凶印信解鎖：全氣血與內力完全回復，並獲得「六扇門金牌捕快」加護（下場戰鬥傷害永久 +20%）。"
    }
  }
};

const DUNGEON_STAGES = [
  { stage: 1, name: "巡山暗哨", enemy: "血影堂小卒", title: "血影堂雜兵", element: "water", hp: 120, sceneKey: "start", gridSize: 4 },
  { stage: 2, name: "荒廟前庭", enemy: "夜行斥候", title: "血影堂探子", element: "wood", hp: 140, sceneKey: "start", gridSize: 4 },
  { stage: 3, name: "雨夜飛簷", enemy: "雙鉤殺手", title: "血影堂外門", element: "fire", hp: 155, sceneKey: "roof_ambush", gridSize: 4 },
  { stage: 4, name: "瓦脊截殺", enemy: "赤刃死士", title: "血影堂精銳", element: "metal", hp: 170, sceneKey: "roof_ambush", gridSize: 4 },
  { stage: 5, name: "竹林關口", enemy: "毒影偏將", title: "血影堂小頭目", element: "earth", hp: 230, sceneKey: "bamboo_duel", gridSize: 4 },
  { stage: 6, name: "神像暗格", enemy: "陰煞傀儡", title: "機關守衛", element: "water", hp: 185, sceneKey: "statue_stealth", gridSize: 5 },
  { stage: 7, name: "幽谷密道", enemy: "鬼面刺客", title: "血影堂暗衛", element: "wood", hp: 200, sceneKey: "statue_stealth", gridSize: 5 },
  { stage: 8, name: "翠影伏兵", enemy: "黑風槍手", title: "血影堂外堂", element: "fire", hp: 215, sceneKey: "bamboo_duel", gridSize: 5 },
  { stage: 9, name: "霜鋒試劍", enemy: "冷月刀客", title: "血影堂內門", element: "metal", hp: 230, sceneKey: "bamboo_duel", gridSize: 5 },
  { stage: 10, name: "斷魂竹林", enemy: "鐵面修羅", title: "血影堂副堂主", element: "earth", hp: 310, sceneKey: "bamboo_duel", gridSize: 5 },
  { stage: 11, name: "渡口迷霧", enemy: "寒江水鬼", title: "黑道散修", element: "water", hp: 245, sceneKey: "luoyang_tavern", gridSize: 5 },
  { stage: 12, name: "酒樓風波", enemy: "城西惡霸", title: "地痞頭目", element: "wood", hp: 260, sceneKey: "luoyang_tavern", gridSize: 5 },
  { stage: 13, name: "長街追影", enemy: "護法冥僧", title: "邪派護法", element: "water", hp: 350, sceneKey: "luoyang_tavern", gridSize: 6 },
  { stage: 14, name: "暗巷刀聲", enemy: "醉劍客", title: "血影堂殺手", element: "metal", hp: 380, sceneKey: "roof_ambush", gridSize: 6 },
  { stage: 15, name: "酒肆伏魔", enemy: "金剛力士", title: "黑市客卿", element: "earth", hp: 420, sceneKey: "luoyang_tavern", gridSize: 6 },
  { stage: 16, name: "寒夜觀星", enemy: "陰煞門主", title: "密宗行者", element: "wood", hp: 460, sceneKey: "statue_stealth", gridSize: 6 },
  { stage: 17, name: "古道攔截", enemy: "青冥劍使", title: "血影堂執事", element: "wood", hp: 325, sceneKey: "bamboo_duel", gridSize: 6 },
  { stage: 18, name: "烽火高臺", enemy: "炎陽拳師", title: "血影堂供奉", element: "fire", hp: 340, sceneKey: "roof_ambush", gridSize: 6 },
  { stage: 19, name: "玄天九幽", enemy: "陣法長老", title: "陣法長老", element: "fire", hp: 500, sceneKey: "jianghu_dawn", gridSize: 8 },
  { stage: 20, name: "血影總舵", enemy: "修羅雙殺", title: "血影堂右使", element: "metal", hp: 550, sceneKey: "luoyang_tavern", gridSize: 8 },
  { stage: 21, name: "泣血密室", enemy: "堂主幻影", title: "血影堂護法", element: "water", hp: 600, sceneKey: "jianghu_dawn", gridSize: 8 },
  { stage: 22, name: "劍塚懸崖", enemy: "心魔幻影", title: "隱世魔修", element: "earth", hp: 650, sceneKey: "jianghu_dawn", gridSize: 8 },
  { stage: 23, name: "洗髓天階", enemy: "逆天護法", title: "血影堂左使", element: "wood", hp: 720, sceneKey: "jianghu_dawn", gridSize: 8 },
  { stage: 24, name: "九幽龍脈", enemy: "副教主帝釋天", title: "叛門長老", element: "fire", hp: 800, sceneKey: "jianghu_dawn", gridSize: 8 },
  { stage: 25, name: "天地血決", enemy: "血影教主・任我笑", title: "幕後元兇", element: "earth", hp: 1200, sceneKey: "jianghu_dawn", gridSize: 8 }
];

const DEFAULT_SLOT_CHARS = ["虛", "位", "以", "待"];
const PATROL_STORAGE_KEY = "wuxia_patrol_v2_tasks";
