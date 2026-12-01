// A Latin name or word read into characters, so seal script can carve it: the common English
// names as Chinese writes them, after the Xinhua conventions for foreign names, the romanised
// Chinese, Korean, Vietnamese and Japanese surnames as their own characters, and any other word
// sound by sound from a table of consonant and vowel. Traditional forms, as seals are cut.
// The page loads this module only when a Latin name is typed.

/** "key:chars" pairs, comma separated, keys lowercase ASCII. */
const table = (s: string) => new Map(s.split(",").map((p) => p.split(":") as [string, string]));

/** Given names, as Chinese writes them. */
const GIVEN = table(
  "james:詹姆斯,john:約翰,robert:羅伯特,michael:邁克爾,william:威廉,david:大衛,richard:理查德,joseph:約瑟夫,thomas:托馬斯,charles:查爾斯,christopher:克里斯托弗,daniel:丹尼爾,matthew:馬修,anthony:安東尼,mark:馬克,donald:唐納德,steven:史蒂文,stephen:斯蒂芬,paul:保羅,andrew:安德魯,joshua:約書亞,kenneth:肯尼思,kevin:凱文,brian:布萊恩,george:喬治,timothy:蒂莫西,ronald:羅納德,edward:愛德華,jason:傑森,jeffrey:傑弗里,ryan:瑞安,jacob:雅各布,gary:加里,nicholas:尼古拉斯,eric:埃里克,jonathan:喬納森,larry:拉里,justin:賈斯汀,scott:斯科特,brandon:布蘭登,benjamin:本傑明,samuel:塞繆爾,gregory:格雷戈里,alexander:亞歷山大,frank:弗蘭克,patrick:帕特里克,raymond:雷蒙德,jack:傑克,dennis:丹尼斯,jerry:傑里,tyler:泰勒,aaron:亞倫,jose:何塞,adam:亞當,nathan:內森,henry:亨利,douglas:道格拉斯,zachary:扎卡里,peter:彼得,kyle:凱爾,ethan:伊森,walter:沃爾特,noah:諾亞,jeremy:傑里米,christian:克里斯蒂安,keith:基思,roger:羅傑,terry:特里,sean:肖恩,shawn:肖恩,austin:奧斯汀,carl:卡爾,arthur:亞瑟,lawrence:勞倫斯,dylan:迪倫,jesse:傑西,jordan:喬丹,bryan:布萊恩,billy:比利,bruce:布魯斯,gabriel:加布里埃爾,logan:洛根,albert:阿爾伯特,alan:艾倫,allen:艾倫,juan:胡安,wayne:韋恩,roy:羅伊,vincent:文森特,ralph:拉爾夫,eugene:尤金,russell:拉塞爾,bobby:博比,mason:梅森,philip:菲利普,phillip:菲利普,louis:路易斯,liam:利亞姆,lucas:盧卡斯,oliver:奧利弗,leo:利奧,max:馬克斯,sam:薩姆,tom:湯姆,tony:托尼,chris:克里斯,mike:邁克,matt:馬特,nick:尼克,ben:本,alex:亞歷克斯,dan:丹,jake:傑克,luke:盧克,owen:歐文,ian:伊恩,evan:埃文,hugo:雨果,felix:費利克斯,oscar:奧斯卡,simon:西蒙,martin:馬丁,victor:維克托,leon:萊昂,marcus:馬庫斯,julian:朱利安,sebastian:塞巴斯蒂安,isaac:艾薩克,connor:康納,hunter:亨特,carlos:卡洛斯,luis:路易斯,miguel:米格爾,diego:迭戈,antonio:安東尼奧,marco:馬可,mario:馬里奧,ivan:伊萬,andre:安德烈,harry:哈里,charlie:查理,joe:喬,jim:吉姆,bob:鮑勃,bill:比爾,will:威爾,tim:蒂姆,steve:史蒂夫,dave:戴夫,jeff:傑夫,greg:格雷格,fred:弗雷德,frederick:弗雷德里克,edwin:埃德溫,elliot:埃利奧特,finn:芬恩,theo:西奧,theodore:西奧多,jasper:賈斯珀,aiden:艾登,caleb:凱萊布,isaiah:以賽亞,elijah:以利亞,gavin:加文,derek:德里克,travis:特拉維斯,joel:喬爾,harrison:哈里森,edgar:埃德加,howard:霍華德,francis:弗朗西斯,dean:迪安,neil:尼爾,glenn:格倫,craig:克雷格,todd:托德,troy:特洛伊,wesley:韋斯利,spencer:斯賓塞,mitchell:米切爾,nelson:納爾遜,leonardo:萊昂納多,mateo:馬特奧,pablo:巴勃羅,pedro:佩德羅,rafael:拉斐爾,francisco:弗朗西斯科,giovanni:喬瓦尼,luca:盧卡,hans:漢斯,karl:卡爾,pierre:皮埃爾,jean:讓," +
    "mary:瑪麗,patricia:帕特里夏,jennifer:珍妮弗,linda:琳達,elizabeth:伊麗莎白,barbara:芭芭拉,susan:蘇珊,jessica:傑西卡,sarah:莎拉,sara:莎拉,karen:凱倫,lisa:麗莎,nancy:南希,betty:貝蒂,margaret:瑪格麗特,sandra:桑德拉,ashley:阿什莉,kimberly:金伯莉,emily:艾米莉,donna:唐娜,michelle:米歇爾,carol:卡羅爾,amanda:阿曼達,dorothy:多蘿西,melissa:梅利莎,deborah:黛博拉,stephanie:斯蒂芬妮,rebecca:麗貝卡,sharon:莎倫,laura:勞拉,cynthia:辛西婭,kathleen:凱瑟琳,amy:艾米,angela:安吉拉,shirley:雪莉,anna:安娜,brenda:布倫達,pamela:帕梅拉,emma:艾瑪,nicole:妮可,helen:海倫,samantha:薩曼莎,katherine:凱瑟琳,catherine:凱瑟琳,kathryn:凱瑟琳,christine:克莉絲汀,rachel:雷切爾,carolyn:卡羅琳,caroline:卡羅琳,janet:珍妮特,maria:瑪麗亞,heather:希瑟,diane:黛安,ruth:露絲,julie:朱莉,olivia:奧利維亞,joyce:喬伊斯,virginia:弗吉尼亞,victoria:維多利亞,kelly:凱莉,lauren:勞倫,christina:克里斯蒂娜,joan:瓊,evelyn:伊芙琳,judith:朱迪思,megan:梅根,andrea:安德烈婭,cheryl:謝麗爾,hannah:漢娜,jacqueline:傑奎琳,martha:瑪莎,gloria:格洛麗亞,teresa:特蕾莎,theresa:特蕾莎,ann:安,anne:安妮,annie:安妮,madison:麥迪遜,frances:弗朗西絲,janice:賈尼斯,abigail:阿比蓋爾,alice:愛麗絲,judy:朱迪,sophia:索菲婭,sophie:蘇菲,grace:格蕾絲,denise:丹尼絲,amber:安柏,doris:多麗絲,marilyn:瑪麗蓮,danielle:丹妮爾,beverly:貝弗莉,isabella:伊莎貝拉,isabel:伊莎貝爾,diana:黛安娜,natalie:娜塔莉,charlotte:夏洛特,marie:瑪麗,kayla:凱拉,ava:艾娃,mia:米婭,chloe:克洛伊,lily:莉莉,zoe:佐伊,ella:艾拉,lucy:露西,jane:簡,kate:凱特,claire:克萊爾,eva:伊娃,nora:諾拉,ruby:露比,iris:艾瑞斯,julia:朱莉婭,ivy:艾薇,stella:斯特拉,hazel:黑茲爾,riley:萊利,nina:尼娜,vanessa:凡妮莎,tiffany:蒂芙尼,cindy:辛迪,wendy:溫迪,jenny:珍妮,amelia:阿米莉亞,harper:哈珀,abby:艾比,ellen:艾倫,rose:羅絲,monica:莫妮卡,erica:艾麗卡,jasmine:賈斯敏,alyssa:艾麗莎,audrey:奧黛麗,bella:貝拉,clara:克拉拉,eleanor:埃莉諾,elena:埃琳娜,fiona:菲奧娜,georgia:喬治婭,jenna:珍娜,josephine:約瑟芬,leah:莉婭,luna:盧娜,maya:瑪雅,molly:莫莉,naomi:娜奧米,paige:佩奇,penelope:佩內洛普,sabrina:薩布麗娜,scarlett:斯嘉麗,valerie:瓦萊麗,vivian:薇薇安,kathy:凱西,katie:凱蒂,maggie:瑪吉,sally:莎莉,peggy:佩吉,beth:貝絲,tina:蒂娜,gina:吉娜,dana:達娜,erin:艾琳,alicia:艾麗西亞,april:艾普莉,june:瓊,ellie:艾莉,elsa:艾爾莎,anya:安雅,sofia:索菲婭,camila:卡米拉,lucia:露西亞,carmen:卡門,ana:安娜,emilia:埃米莉亞,ingrid:英格麗德,astrid:阿斯特麗德",
);

/** English and European family names, as Chinese writes them. */
const FAMILY = table(
  "smith:史密斯,johnson:約翰遜,williams:威廉斯,brown:布朗,jones:瓊斯,miller:米勒,davis:戴維斯,garcia:加西亞,rodriguez:羅德里格斯,wilson:威爾遜,martinez:馬丁內斯,anderson:安德森,taylor:泰勒,thomas:托馬斯,hernandez:埃爾南德斯,moore:摩爾,martin:馬丁,jackson:傑克遜,thompson:湯普森,white:懷特,lopez:洛佩斯,gonzalez:岡薩雷斯,harris:哈里斯,clark:克拉克,lewis:劉易斯,robinson:羅賓遜,walker:沃克,perez:佩雷斯,hall:霍爾,allen:艾倫,sanchez:桑切斯,wright:賴特,king:金,scott:斯科特,green:格林,baker:貝克,adams:亞當斯,nelson:納爾遜,hill:希爾,ramirez:拉米雷斯,campbell:坎貝爾,mitchell:米切爾,roberts:羅伯茨,carter:卡特,phillips:菲利普斯,evans:埃文斯,turner:特納,torres:托雷斯,parker:帕克,collins:柯林斯,edwards:愛德華茲,stewart:斯圖爾特,flores:弗洛雷斯,morris:莫里斯,murphy:墨菲,rivera:里維拉,cook:庫克,rogers:羅傑斯,morgan:摩根,peterson:彼得森,cooper:庫珀,reed:里德,bailey:貝利,bell:貝爾,gomez:戈麥斯,kelly:凱利,howard:霍華德,ward:沃德,cox:考克斯,diaz:迪亞斯,richardson:理查森,wood:伍德,watson:沃森,brooks:布魯克斯,bennett:貝內特,gray:格雷,grey:格雷,james:詹姆斯,reyes:雷耶斯,cruz:克魯斯,hughes:休斯,price:普賴斯,myers:邁爾斯,foster:福斯特,sanders:桑德斯,ross:羅斯,morales:莫拉萊斯,powell:鮑威爾,sullivan:沙利文,russell:拉塞爾,ortiz:奧爾蒂斯,jenkins:詹金斯,perry:佩里,butler:巴特勒,barnes:巴恩斯,fisher:費舍爾,henderson:亨德森,coleman:科爾曼,simmons:西蒙斯,patterson:帕特森,jordan:喬丹,reynolds:雷諾茲,hamilton:漢密爾頓,graham:格雷厄姆,alexander:亞歷山大,wallace:華萊士,griffin:格里芬,west:韋斯特,cole:科爾,hayes:海斯,gibson:吉布森,bryant:布萊恩特,ellis:埃利斯,stevens:史蒂文斯,murray:默里,ford:福特,marshall:馬歇爾,owens:歐文斯,mcdonald:麥克唐納,harrison:哈里森,kennedy:肯尼迪,wells:韋爾斯,woods:伍茲,washington:華盛頓,freeman:弗里曼,burns:伯恩斯,henry:亨利,simpson:辛普森,crawford:克勞福德,porter:波特,mason:梅森,gordon:戈登,wagner:瓦格納,hunter:亨特,palmer:帕爾默,black:布萊克,holmes:霍姆斯,stone:斯通,meyer:邁耶,mills:米爾斯,warren:沃倫,fox:福克斯,rose:羅斯,rice:賴斯,schmidt:施密特,patel:帕特爾,ferguson:弗格森,ryan:瑞安,fernandez:費爾南德斯,daniels:丹尼爾斯,gardner:加德納,payne:佩恩,pierce:皮爾斯,arnold:阿諾德,spencer:斯賓塞,peters:彼得斯,hawkins:霍金斯,grant:格蘭特,hansen:漢森,hart:哈特,elliott:埃利奧特,knight:奈特,bradley:布拉德利,mueller:穆勒,muller:穆勒,schneider:施奈德,fischer:菲舍爾,weber:韋伯,becker:貝克爾,wolf:沃爾夫,schulz:舒爾茨,dubois:杜波依斯,laurent:洛朗,rossi:羅西,russo:魯索,silva:席爾瓦,santos:桑托斯,costa:科斯塔,oliveira:奧利維拉,cohen:科恩,levy:利維,ivanov:伊萬諾夫,petrov:彼得羅夫,singh:辛格,kumar:庫馬爾,shah:沙阿,khan:汗,ali:阿里,ahmed:艾哈邁德,obrien:奧布萊恩,oconnor:奧康納,kim:金",
);

/** Romanised Chinese (pinyin, Wade-Giles, Cantonese, Hokkien), Korean, Vietnamese and Japanese
 * surnames, written as the surname they spell. Where one spelling stands for several, the
 * commonest. */
const SURNAME = table(
  "wang:王,li:李,zhang:張,liu:劉,chen:陳,yang:楊,huang:黃,zhao:趙,wu:吳,zhou:周,xu:徐,sun:孫,ma:馬,zhu:朱,hu:胡,guo:郭,he:何,gao:高,lin:林,luo:羅,zheng:鄭,liang:梁,xie:謝,song:宋,tang:唐,han:韓,feng:馮,deng:鄧,cao:曹,peng:彭,zeng:曾,xiao:蕭,tian:田,dong:董,pan:潘,yuan:袁,cai:蔡,jiang:蔣,yu:余,du:杜,ye:葉,cheng:鄭,wei:魏,su:蘇,lu:盧,ding:丁,ren:任,shen:沈,yao:姚,cui:崔,zhong:鍾,tan:陳,fan:范,jin:金,shi:石,liao:廖,jia:賈,xia:夏,fu:傅,fang:方,zou:鄒,xiong:熊,bai:白,meng:孟,qin:秦,qiu:邱,hou:侯,yin:尹,xue:薛,yan:嚴,duan:段,lei:雷,long:龍,shao:邵,qian:錢,kong:孔,mao:毛,wen:文,mo:莫,ouyang:歐陽,situ:司徒,zhuge:諸葛,sima:司馬,gu:顧,kang:康,hong:洪,lai:賴,wan:萬,lv:呂,lyu:呂,ke:柯,zhan:詹,niu:牛,qi:齊,an:安,chang:張,chiang:蔣,chou:周,chu:朱,hsu:許,hung:洪,kao:高,kuo:郭,lee:李,tsai:蔡,tsao:曹,tseng:曾,tsui:徐,yeh:葉,hsieh:謝,chao:趙,chien:錢,sung:宋,teng:鄧,tung:董,pai:白,chan:陳,wong:黃,cheung:張,lau:劉,leung:梁,ho:何,ng:吳,lam:林,tsang:曾,chow:周,kwok:郭,yip:葉,lo:羅,law:羅,mak:麥,kwan:關,fung:馮,tam:譚,yeung:楊,siu:蕭,tse:謝,choi:蔡,chiu:趙,fong:方,hui:許,lui:呂,mok:莫,poon:潘,shum:岑,so:蘇,sze:施,tong:唐,wai:韋,yau:丘,yuen:袁,au:區,chau:周,chung:鍾,choy:蔡,ip:葉,kam:甘,kan:簡,lok:駱,louie:雷,mui:梅,ngai:魏,pang:彭,suen:孫,tai:戴,yee:余,eng:伍,quan:關,woo:胡,young:楊,lim:林,ong:王,goh:吳,koh:許,teo:張,tay:鄭,chua:蔡,low:劉,yeo:楊,sim:沈,ang:洪,quek:郭,khoo:邱,toh:卓,park:朴,choe:崔,jung:鄭,jeong:鄭,cho:趙,yoon:尹,jang:張,kwon:權,hwang:黃,ahn:安,yoo:柳,ryu:柳,jeon:全,ko:高,moon:文,son:孫,bae:裴,baek:白,heo:許,nam:南,noh:盧,roh:盧,ha:河,kwak:郭,cha:車,joo:朱,min:閔,seo:徐,shin:申,oh:吳,nguyen:阮,tran:陳,le:黎,pham:范,hoang:黃,huynh:黃,phan:潘,vu:武,vo:武,dang:鄧,bui:裴,ngo:吳,duong:楊,truong:張,dinh:丁,tanaka:田中,suzuki:鈴木,sato:佐藤,takahashi:高橋,watanabe:渡邊,ito:伊藤,yamamoto:山本,nakamura:中村,kobayashi:小林,kato:加藤,yoshida:吉田,yamada:山田,sasaki:佐佐木,yamaguchi:山口,matsumoto:松本,inoue:井上,kimura:木村,hayashi:林,shimizu:清水,yamazaki:山崎,mori:森,abe:阿部,ikeda:池田,hashimoto:橋本,ishikawa:石川,ogawa:小川,okada:岡田,goto:後藤,hasegawa:長谷川,murakami:村上,kondo:近藤,ishii:石井,sakamoto:坂本,endo:遠藤,aoki:青木,fujii:藤井,nishimura:西村,fukuda:福田,ota:太田,miura:三浦,fujita:藤田,okamoto:岡本,matsuda:松田,nakagawa:中川,nakano:中野,harada:原田,ono:小野,tamura:田村,takeuchi:竹內,kaneko:金子,wada:和田,nakayama:中山,ishida:石田,ueda:上田,morita:森田,honda:本田,miyazaki:宮崎,miyamoto:宮本,fujiwara:藤原,takeda:武田,sakurai:櫻井,kinoshita:木下,nomura:野村,arai:新井",
);

/** Words with characters of their own: the site's names, and the paper stencils Katagami is named for. */
const WORDS = table("shirushi:印,yinni:印泥,katagami:型紙");

/** Pinyin syllables as the characters Chinese given names most often use for them. */
const PINYIN = table(
  "xiao:小,ming:明,wei:偉,hua:華,jun:俊,jie:傑,hui:慧,ling:玲,mei:美,li:麗,yan:燕,hong:紅,ying:英,fang:芳,jing:靜,lan:蘭,yu:宇,hao:浩,yi:怡,xin:欣,yang:陽,zi:子,han:涵,rui:睿,chen:晨,xuan:軒,tian:天,bo:博,wen:文,qiang:強,jian:建,guo:國,ping:平,an:安,kai:凱,lei:磊,peng:鵬,fei:飛,tao:濤,long:龍,feng:峰,bin:斌,jia:佳,xue:雪,qing:清,yun:雲,xia:霞,juan:娟,na:娜,ting:婷,qian:倩,lu:璐,shu:淑,min:敏,zhen:珍,zhi:志,cheng:成,dong:東,yong:勇,gang:剛,hai:海,shan:山,lin:林,sen:森,hang:航,zhe:哲,ze:澤,yuan:源,xu:旭,kang:康,le:樂,nan:楠,ning:寧,qi:琪,si:思,yue:悅,meng:夢,xiang:翔,liang:亮,song:松,he:和,ke:可,ru:如,shi:詩,wan:婉,xiu:秀,yao:瑤,ye:燁,yin:茵,zhong:忠,jin:錦,quan:泉,sheng:生,shuang:雙,wu:武,xian:賢,xing:星,ya:雅,qiu:秋,chun:春,dan:丹,di:迪,fu:福,gui:貴,heng:恆,hu:虎,huan:歡,jiao:嬌,kun:坤,lang:朗,man:曼,mu:慕,nuo:諾,pei:佩,qin:琴,rong:榮,shao:紹,tong:彤,xi:熙,you:優,zhan:展,zhao:昭,zhu:竹,zong:宗,da:達,de:德,ji:吉,jue:珏,ran:然,shen:深,tai:泰,xun:迅,zhuo:卓,ao:傲,biao:彪,chao:超,fan:凡,ge:歌,huai:懷,kuan:寬,mo:墨,qun:群,sha:莎,shun:順,wang:旺,zhang:章,zheng:正",
);

/** A word read as pinyin syllables, longest first, or null when it is not all pinyin. */
function pinyin(w: string): Piece[] | null {
  if (w.length < 2) return null;
  const go = (i: number): Piece[] | null => {
    if (i === w.length) return [];
    for (let n = Math.min(6, w.length - i); n >= 1; n--) {
      const letters = w.slice(i, i + n), ch = PINYIN.get(letters);
      if (!ch) continue;
      const rest = go(i + n);
      if (rest) return [{ letters, chars: ch }, ...rest];
    }
    return null;
  };
  return go(0);
}

/** Each onset's characters before a, e, i, o, u and ai, alone, and before an, en, in, on and un. */
export const COLS = ["a", "e", "i", "o", "u", "ai", "", "an", "en", "in", "on", "un"];
export const GRID: Record<string, string> = {
  "": "阿埃伊奧烏艾厄安恩因昂溫",
  b: "巴貝比博布拜布班本賓邦本",
  p: "帕佩皮波普派普潘彭平龐彭",
  d: "達德迪多杜戴德丹登丁東頓",
  t: "塔特蒂托圖泰特坦滕廷通頓",
  g: "加蓋吉戈古蓋格甘根金貢貢",
  k: "卡凱基科庫凱克坎肯金孔昆",
  f: "法費菲福富法弗凡芬芬豐豐",
  v: "瓦維維沃武瓦夫萬文文旺溫",
  s: "薩塞西索蘇賽斯桑森辛松孫",
  z: "扎澤齊佐祖宰茲贊曾津宗尊",
  sh: "沙謝希肖舒夏什尚申欣雄舜",
  h: "哈赫希霍胡海赫漢亨欣洪洪",
  r: "拉雷里羅魯賴爾蘭倫林朗倫",
  m: "馬梅米莫穆邁姆曼門明蒙曼",
  n: "納內尼諾努奈恩南嫩寧農嫩",
  l: "拉萊利洛盧萊爾蘭倫林隆倫",
  w: "瓦韋威沃伍懷烏萬溫溫旺溫",
  y: "亞耶伊約尤亞伊揚延因永雲",
  ch: "查切奇喬丘柴奇錢琴欽瓊瓊",
  j: "賈傑吉喬朱賈奇簡珍金瓊瓊",
  kw: "夸奎奎闊庫誇克寬昆昆寬昆",
};

/** A sound, and where its letters start in the word as read. */
type Sound = ({ c: string } | { v: string }) & { at: number };
const VOWEL = /[aeiouy]/;

/** A word's sounds, read from its spelling by English rules: digraphs, a soft c and g, a
 * silent final e that lengthens the vowel before it, and r and h silent after a vowel. `from`
 * maps each letter of the word as read back to the word as typed, since doubled consonants
 * read as one. */
function sounds(word: string): { s: Sound[]; from: number[] } {
  let w = "";
  const from: number[] = [];
  for (let i = 0; i < word.length; i++) {
    if (i > 0 && word[i] === word[i - 1] && !"aeiou".includes(word[i])) continue;
    w += word[i];
    from.push(i);
  }
  let long = -1;
  const m = w.match(/^(.*[^aeiou]|)([aeiou])([b-df-hj-np-tvz])e$/);
  if (m && w.length > 3) {
    long = m[1].length;
    w = w.slice(0, -1);
  } else if (w.length > 3 && /[^aeiou]e$/.test(w) && /[aeiouy]/.test(w.slice(0, -2))) w = w.slice(0, -1);
  const out: Sound[] = [];
  let i = 0;
  const vowel = (v: string) => out.push({ v, at: i });
  const cons = (c: string) => out.push({ c, at: i });
  while (i < w.length) {
    const rest = w.slice(i), next = w[i + 1] ?? "", prevVowel = i > 0 && VOWEL.test(w[i - 1]);
    const at = (s: string) => rest.startsWith(s);
    if (i === long) {
      vowel({ a: "e", e: "i", i: "ai", o: "o", u: "u" }[w[i]]!);
      i += 1;
    } else if (at("igh")) (vowel("ai"), (i += 3));
    else if (at("eau")) (vowel("o"), (i += 3));
    else if (at("tch")) (cons("ch"), (i += 3));
    else if (at("sch")) (cons("sh"), (i += 3));
    else if (at("ee") || at("ea") || (at("ie") && i + 2 === w.length)) (vowel("i"), (i += 2));
    else if (at("ey")) (vowel(i + 2 === w.length ? "i" : "e"), (i += 2));
    else if (at("ai") || at("ay") || at("ei")) (vowel("e"), (i += 2));
    else if (at("oo") || at("ou") || at("ue") || at("ew") || at("eu")) (vowel("u"), (i += 2));
    else if (at("ow") || at("oa") || at("oe") || at("au") || at("aw")) (vowel("o"), (i += 2));
    else if (at("oi") || at("oy")) (vowel("o"), (i += 1), vowel("i"), (i += 1));
    else if (at("ch")) (cons("ch"), (i += 2));
    else if (at("sh")) (cons("sh"), (i += 2));
    else if (at("ph")) (cons("f"), (i += 2));
    else if (at("th")) (cons("s"), (i += 2));
    else if (at("wh")) (cons("w"), (i += 2));
    else if (at("ck")) (cons("k"), (i += 2));
    else if (at("qu")) (cons("kw"), (i += 2));
    else if (i === 0 && (at("wr") || at("kn"))) (cons(w[1]), (i += 2));
    else if (at("gh")) (i === 0 && cons("g"), (i += 2));
    else if (at("ng") && prevVowel) (cons("n"), (i += 2));
    else if (at("wa") && !/[aeiouy]/.test(w[i + 2] ?? "")) (cons("w"), vowel("o"), (i += 2));
    else {
      const ch = w[i];
      if ("aeiou".includes(ch)) vowel(ch);
      else if (ch === "y") VOWEL.test(next) && !prevVowel ? cons("y") : vowel("i");
      else if (ch === "c") cons(/[eiy]/.test(next) ? "s" : "k");
      else if (ch === "g") cons(/[eiy]/.test(next) && i > 0 ? "j" : "g");
      else if (ch === "x") i === 0 ? cons("z") : (cons("k"), cons("s"));
      else if (ch === "q") cons("k");
      else if ((ch === "r" || ch === "h" || ch === "w") && prevVowel && !VOWEL.test(next)) {
        // silent after a vowel
      } else cons(ch);
      i += 1;
    }
  }
  return { s: out, from };
}

/** One syllable of a reading: the letters it reads, its character, and for a syllable read by
 * sound, its cell in GRID. */
export interface Piece {
  letters: string;
  chars: string;
  cell?: [string, string];
}

/** A word read sound by sound: each consonant with the vowel after it, a vowel and n before
 * a consonant as one syllable, and any other consonant alone. Each syllable keeps the letters
 * up to the next one, so silent letters stay with the sound before them. */
export function spell(word: string): Piece[] {
  const { s, from } = sounds(word);
  const found: { at: number; chars: string; cell: [string, string] }[] = [];
  for (let i = 0; i < s.length; ) {
    const a = s[i];
    let onset = "";
    if ("c" in a) {
      const b = s[i + 1];
      if (!b || !("v" in b)) {
        if (GRID[a.c] && !(a.c === "y" || a.c === "w" || a.c === "h")) found.push({ at: a.at, chars: GRID[a.c][COLS.indexOf("")], cell: [a.c, ""] });
        i += 1;
        continue;
      }
      onset = a.c;
      i += 1;
    }
    const at = "c" in a ? a.at : s[i].at;
    const v = (s[i] as { v: string }).v;
    const n = s[i + 1], after = s[i + 2];
    const key = GRID[onset] ? onset : "";
    const col = n && "c" in n && n.c === "n" && (!after || !("v" in after)) && v !== "ai" ? v + "n" : v;
    found.push({ at, chars: GRID[key][COLS.indexOf(col)], cell: [key, col] });
    i += col === v ? 1 : 2;
  }
  return found.map((f, k) => {
    const start = k === 0 ? 0 : from[f.at];
    const end = k + 1 < found.length ? from[found[k + 1].at] : word.length;
    return { letters: word.slice(start, end), chars: f.chars, cell: f.cell };
  });
}

const plain = (w: string) => w.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z]/g, "");

/** A word's sounds as plain keys, read as English spelling reads: consonants as b, k, sh, ch and
 * so on, vowels as a, e, i, o, u and ai. The hieroglyph and cuneiform spellings start here. */
export function phones(word: string): string[] {
  return sounds(plain(word)).s.map((x) => ("c" in x ? x.c : x.v));
}

/** How a word was read: a word with characters of its own, a given or family name as Chinese
 * writes it, an East Asian surname, pinyin, or sound by sound. */
export type How = "word" | "given" | "family" | "surname" | "pinyin" | "sound";

export interface Part {
  word: string;
  how: How;
  chars: string;
  pieces: Piece[];
}

/** A reading: its characters, its words in the order they are written, and that order. */
export interface Reading {
  chars: string;
  order: "surname first" | "given name first" | "as typed";
  parts: Part[];
}

function part(word: string, how?: How): Part {
  const whole = (h: How, chars: string): Part => ({ word, how: h, chars, pieces: [{ letters: word, chars }] });
  if (how === "surname") return whole("surname", SURNAME.get(word)!);
  if (how === "family") return whole("family", FAMILY.get(word)!);
  if (WORDS.has(word)) return whole("word", WORDS.get(word)!);
  if (GIVEN.has(word)) return whole("given", GIVEN.get(word)!);
  if (FAMILY.has(word)) return whole("family", FAMILY.get(word)!);
  if (SURNAME.has(word)) return whole("surname", SURNAME.get(word)!);
  const py = pinyin(word);
  const pieces = py ?? spell(word);
  return { word, how: py ? "pinyin" : "sound", chars: pieces.map((p) => p.chars).join(""), pieces };
}

/** A Latin name or phrase read into characters. A name with a romanised East Asian surname is
 * written surname first, as that name is written at home: Kevin Liu as 劉凱文, Kim Minjun as
 * 金敏俊. A name ending in a known Western family name keeps its order, first and last names
 * only, as Chinese writes Michael Smith 邁克爾史密斯. Anything else is read word by word in
 * order. Null when the text has no Latin letters. */
export function read(text: string): Reading | null {
  const words = text.split(/[\s,.·]+/).map(plain).filter(Boolean);
  if (!words.length) return null;
  const done = (order: Reading["order"], parts: Part[]): Reading => ({ chars: parts.map((p) => p.chars).join(""), order, parts });
  const first = words[0], last = words[words.length - 1];
  if (words.length === 1) return done("as typed", [part(first)]);
  const east = (w: string) => SURNAME.has(w) && !GIVEN.has(w);
  if (east(first)) return done("surname first", [part(first, "surname"), ...words.slice(1).map((w) => part(w))]);
  if (east(last)) return done("surname first", [part(last, "surname"), ...words.slice(0, -1).map((w) => part(w))]);
  if (FAMILY.has(last)) return done("given name first", [part(first), part(last, "family")]);
  return done("as typed", words.map((w) => part(w)));
}

/** A Latin name or phrase in characters, or "" when the text has no Latin letters. */
export function transliterate(text: string): string {
  return read(text)?.chars ?? "";
}

/** Every character a reading can write, for tools/pinyin.ts. */
export function characters(): string[] {
  const all = new Set<string>();
  for (const t of [GIVEN, FAMILY, SURNAME, WORDS, PINYIN]) for (const v of t.values()) for (const ch of v) all.add(ch);
  for (const row of Object.values(GRID)) for (const ch of row) all.add(ch);
  return [...all];
}
