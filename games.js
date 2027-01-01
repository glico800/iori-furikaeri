// ================= 棚に ならべる ゲーム（作った 順番） =================
// slug: g/ の 中の フォルダ と covers/ の 絵の 名前 / name: 本当の 名前 / tag: 棚の ふだ（短く）
// 合体の 名前の 部品 → a: 先頭（だれが） m: まんなか（どんな） b: さいご（何になって 何をする）
// cry: 鳴き声 / kana: 電車の 遊びで 書く 字 / mix: まざった ときの 出てきかた（main.js の MOVES）
const GAMES = [
  { slug: 'fueru-ball', name: 'ふえる ボール', tag: 'ボール', a: 'ボール', m: 'ふえる', b: '分身ボール', cry: 'ふえるよ！', kana: 'ふえ', mix: 'bounce' },
  { slug: 'ushi-renda', name: 'うし れんだ', tag: 'うし', a: 'うし', m: 'モォー', b: '天空うしダッシュ', cry: 'モォー！', kana: 'うし', mix: 'run' },
  { slug: 'henteko-senpuki', name: 'へんてこ扇風機', tag: '扇風機', a: '扇風機', m: 'ビュービュー', b: 'へんてこ扇風機', cry: 'ブオーン！', kana: 'せん', mix: 'fly' },
  { slug: 'horihori-scoop', name: 'ホリホリスコップサメギャーゲーム', tag: 'サメギャー', a: 'サメ', m: 'ギャー', b: 'ホリホリスコップ', cry: 'ハロー！', kana: 'さめ', mix: 'rise' },
  { slug: 'ringo-otoshi', name: 'リンゴ落としゲーム', tag: 'リンゴ', a: 'うさぎ', m: 'ぴょんぴょん', b: 'リンゴ落とし', cry: 'ぴょーん！', kana: 'りん', mix: 'hop' },
  { slug: 'unchi-buriburi', name: 'うんちブリブリゲーム', tag: 'ブリブリ', a: 'うんち', m: 'ブリブリ', b: 'うんちジャー', cry: 'ブリッ！', kana: 'うん', mix: 'fall' },
  { slug: 'kakijun-densha', name: '書き順でんしゃ', tag: 'でんしゃ', a: 'でんしゃ', m: 'ガタンゴトン', b: '書き順電車', cry: 'ガタンゴトン！', kana: 'てん', mix: 'run' },
  { slug: 'tsukurou-terrarium', name: '作ろうテラリウム！', tag: 'テラリウム', a: '大工さん', m: 'トンテンカン', b: 'テラリウム工事', cry: 'よいしょ！', kana: 'たい', mix: 'fall' },
  { slug: 'kokki-quiz', name: '国旗クイズ', tag: '国旗', a: '国旗', m: 'ひらひら', b: '国旗クイズ', cry: 'ピンポーン！', kana: 'はた', mix: 'fly' },
  { slug: 'lift-de-hakobou', name: 'リフトで運ぼう', tag: 'リフト', a: 'リフト', m: 'のぼるのぼる', b: '滝池リフト', cry: 'のぼるぞー！', kana: 'のほ', mix: 'rise' },
  { slug: 'umi-kokki-puzzle', name: '海と国旗のパズルの世界を旅しよう！', tag: '海パズル', a: 'シャチ', m: 'ブクブク', b: '潜水艦パズル', cry: 'きゅいーん！', kana: 'うみ', mix: 'rise' },
  { slug: 'okome-bakudan', name: 'お米爆弾ゲーム', tag: 'お米爆弾', a: 'お米', m: 'うまい', b: 'おにぎり爆弾', cry: 'うまい！', kana: 'こめ', mix: 'bomb' },
  { slug: 'obake-kakurenbo', name: 'お化けから隠れよう！', tag: 'お化け', a: 'お化け', m: 'ヒュードロ', b: 'お化けかくれんぼ', cry: 'ハロー！', kana: 'おけ', mix: 'peek' },
  { slug: 'nanken', name: '何県かな？', tag: '何県？', a: '日本地図', m: 'ご当地', b: '何県クイズ', cry: '何県かな？', kana: 'けん', mix: 'fly' },
  { slug: 'reizouko-undoukai', name: '真夜中の冷蔵庫大運動会', tag: '冷蔵庫', a: 'プリン', m: 'うおおお', b: '冷蔵庫大運動会', cry: 'うおおお！', kana: 'ふり', mix: 'run' },
  { slug: 'kyoiku-dokei', name: '教育時計', tag: '時計', a: '時計', m: 'チクタク', b: 'ぐるぐる時計', cry: 'チクタク！', kana: 'とけ', mix: 'bounce' },
  { slug: 'jintai-puzzle', name: '人体パズル', tag: '人体', a: 'ガイコツ', m: 'ドックン', b: '人体パズル', cry: 'ドックン！', kana: 'ほね', mix: 'hop' },
  { slug: 'uma-penpen', name: '馬ペンペン', tag: '馬', a: '馬', m: 'ペンペン', b: '馬レース', cry: 'ヒヒーン！', kana: 'うま', mix: 'run' },
  { slug: 'oni-no-inuma', name: '鬼の居ぬ間にうんちをしよう', tag: '鬼', a: '鬼', m: 'こっそり', b: '鬼の居ぬ間', cry: '鬼だぞ！', kana: 'おに', mix: 'peek' },
  { slug: 'original-terra', name: 'オリジナルテラクラフト', tag: 'テラクラフト', a: '森', m: 'モリモリ', b: 'テラクラフト', cry: 'モリモリ！', kana: 'もり', mix: 'rise' },
  { slug: 'kurukuru-perm', name: 'くるくるパーマ', tag: 'パーマ', a: 'パーマ', m: 'くるくる', b: 'モコモコ美容室', cry: 'くるくるー！', kana: 'くる', mix: 'bounce' },
  { slug: 'room', name: 'ルーム', tag: 'ルーム', a: 'お家', m: 'ピカピカ', b: '家具ならべ', cry: 'いらっしゃい！', kana: 'いえ', mix: 'fall' },
  { slug: 'tamago', name: 'たまごっちっぽ', tag: 'たまご', a: 'たまご', m: 'もぐもぐ', b: 'お寿司そだて', cry: 'お寿司！', kana: 'たま', mix: 'hop' },
];

// ================= とくべつな 合体（ここに 足すと ふえる） =================
// games: slug を 1ばん目＝だれが / 2ばん目＝何になって 何をする / 3ばん目＝まざって、さいごに ごほうびを くれる の 順に 書く
// name: 名前 / cry: 出てきた ときの ことば / boom: 当たった ときの ことば / big: 大きさ（何ばい）
// carry: 頭に 乗せる もの / forms: すすむたびに 変わる 形 / kana: 書く 字 / horse: パーマの さいごに 鼻に お化けを 乗せる
const SPECIAL = [
  { games: ['ushi-renda', 'okome-bakudan'], name: 'うしおにぎり爆弾', cry: 'モォー！バーン！', boom: 'バーン！', big: 1.25 },
  { games: ['horihori-scoop', 'kakijun-densha', 'tamago'], name: 'サメでんしゃ卵パカッ', cry: 'ハロー！出発！', big: 1.2, carry: 'kakijun-densha', kana: 'さめ',
    forms: ['horihori-scoop', 'kakijun-densha', 'umi-kokki-puzzle', 'henteko-senpuki', 'fueru-ball', 'tamago'] },
  { games: ['uma-penpen', 'kurukuru-perm'], name: '馬くるくるパーマ', cry: 'ヒヒーン！くるくる！', horse: true },
];
