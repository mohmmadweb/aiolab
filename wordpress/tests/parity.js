/* همسانی موتور تطبیق PHP (aio_match_cv) و JS (match.js) روی داده‌ی واقعی سایت — بدون مرورگر */
const { wp, check, done } = require("./lib");
const fs = require("fs"), vm = require("vm"), path = require("path");
const out = JSON.parse(wp(`$d = aio_data(); $admin = (int) (get_users(["role"=>"administrator","number"=>1,"fields"=>"ID"])[0] ?? 1);
$c = []; foreach (get_users(["meta_key"=>"aio_cv","meta_compare"=>"EXISTS","fields"=>"ID","number"=>1000]) as $u) { $x = aio_talent_candidate((int)$u); if ($x) $c[] = $x; }
$p = aio_talent_positions($admin); $s = [];
foreach ($c as $x) foreach ($p as $j) $s[$x["id"].":".$j["id"]] = aio_match_cv($x, $j)["score"];
echo json_encode(["d"=>array_intersect_key($d, array_flip(["AIO_SKILLS","AIO_SKILL_LEVELS","AIO_DEGREE_LEVELS","AIO_LICENSES","AIO_LANGUAGES","AIO_MATCH_WEIGHTS","AIO_SENIORITY","AIO_LANG_LEVELS"])), "c"=>$c, "p"=>$p, "s"=>$s], JSON_UNESCAPED_UNICODE);`));
const ctx = Object.assign({}, out.d); vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, "../../assets/js/match.js"), "utf8") + ";globalThis.AioMatch = AioMatch;", ctx);
let n = 0; const bad = [];
out.c.forEach(c => out.p.forEach(j => { const k = c.id + ":" + j.id, js = ctx.AioMatch.score(c, j).score; n++; if (js !== out.s[k]) bad.push(`${k} js=${js} php=${out.s[k]}`); }));
check(n > 0 && !bad.length, `موتور PHP و JS روی ${out.c.length} رزومه × ${out.p.length} پوزیشن (${n} زوج) یکسان است` + (bad.length ? " — " + bad.slice(0, 5).join(", ") : ""));

/* ۱۴۰۵/۰۹ مهارت روی دستگاه (haveFor) و گواهی دوره‌ی الزامی — موارد ساختگی که هر چهار حالت و شرط دوره را پوشش می‌دهند */
const syn = JSON.parse(wp(`$dev = aio_hiring_device_ids(); $sk = array_values(array_diff(array_column(aio_catalog("aio_skill"), "id"), $dev));
$d1 = $dev[0]; $d2 = $dev[1]; $s1 = $sk[0]; $s2 = $sk[1];
$base = ["gender"=>"آقا","birth"=>"1994-05-15","provinceId"=>"tehran","city"=>"تهران","targetRoles"=>[],"experience"=>[],"education"=>[],"licenses"=>[],"langs"=>[]];
$c = [
  $base + ["id"=>9001,"skills"=>[["id"=>$s1,"lvl"=>4,"device"=>$d1]],"courseCerts"=>[11]],
  $base + ["id"=>9002,"skills"=>[["id"=>$s1,"lvl"=>5,"device"=>$d2],["id"=>$d1,"lvl"=>3]]],
  $base + ["id"=>9003,"skills"=>[["id"=>$s1,"lvl"=>4]],"courseCerts"=>[11,12]],
  $base + ["id"=>9004,"skills"=>[["id"=>$d1,"lvl"=>5],["id"=>$s2,"lvl"=>2,"device"=>$d1]]],
];
$j = [
  ["id"=>8001,"provinceId"=>"tehran","city"=>"تهران","req"=>["skills"=>[["id"=>$s1,"w"=>8,"lvl"=>4,"must"=>true,"device"=>$d1],["id"=>$s2,"w"=>3,"lvl"=>2]]]],
  ["id"=>8002,"provinceId"=>"tehran","city"=>"تهران","req"=>["skills"=>[["id"=>$s1,"w"=>5,"lvl"=>3]],"courses"=>[11]]],
  ["id"=>8003,"provinceId"=>"tehran","city"=>"تهران","req"=>["skills"=>[["id"=>$s2,"w"=>5,"lvl"=>3,"device"=>$d1]],"courses"=>[12]]],
];
$s = []; foreach ($c as $x) foreach ($j as $y) $s[$x["id"].":".$y["id"]] = aio_match_cv($x, $y)["score"];
echo json_encode(["c"=>$c, "p"=>$j, "s"=>$s], JSON_UNESCAPED_UNICODE);`));
let sn = 0; const sbad = []; const seen = new Set();
syn.c.forEach(c => syn.p.forEach(j => { const k = c.id + ":" + j.id, js = ctx.AioMatch.score(c, j).score; sn++; seen.add(js); if (js !== syn.s[k]) sbad.push(`${k} js=${js} php=${syn.s[k]}`); }));
check(sn === 12 && !sbad.length && seen.size >= 4, `مهارت روی دستگاه و گواهی دوره‌ی الزامی: PHP و JS روی ${sn} زوج ساختگی یکسان است (امتیازها: ${[...seen].join("، ")})` + (sbad.length ? " — " + sbad.join(", ") : ""));
done();
