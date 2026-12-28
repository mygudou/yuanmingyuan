# 战役复测

本页命令从仓库根目录运行。先用 `python3 campaign/rebuild.py` 生成单文件。当前记录在 [redesign/](redesign/)，保留本目录旧版记录作对照。[在线清单](../web/manifest.json)里的 `sha256` 对应离线包解压后的 `game.html`。

## 空手的人

```sh
node pace/standwatch.cjs
node pace/whistleturn.cjs
node pace/patrol.cjs
node pace/portarms.cjs
node pace/cease.cjs
node pace/parting.cjs
node pace/garment.cjs
node pace/hem.cjs
node pace/stockrest.cjs
node pace/sightgap.cjs
node pace/oldsoles.cjs
node pace/westpoint.cjs
node pace/whitepath.cjs
node pace/bankslope.cjs
node pace/treadmap.cjs
DT=.04 BOOT_TEST=1 node pace/offline.cjs fightcheck
DT=.064 TOUCH=1 PORTRAIT=1 EAST=1 BARREL_REST=post node pace/offline.cjs againcheck
DT=.04 EAST=1 BARREL_REST=rest node pace/offline.cjs againcheck
DT=.064 TOUCH=1 PORTRAIT=1 IRON=meet node pace/offline.cjs barrelcheck
DT=.064 TOUCH=1 PORTRAIT=1 MESSAGE=voice MOUNT_LETTER=1 node pace/offline.cjs bridgewordcheck
DT=.04 MESSAGE=voice NAME_ONLY=1 node pace/offline.cjs bridgewordcheck
DT=.064 TOUCH=1 PORTRAIT=1 MESSAGE=voice INTERRUPT_SIGN=1 node pace/offline.cjs bridgewordcheck
DT=.04 BACK_COURT=1 HORSE_SKIN=1 node pace/offline.cjs ninthcheck
DT=.064 TOUCH=1 PORTRAIT=1 SOUTH_BRIDGE=1 HORSE_SKIN=1 node pace/offline.cjs whitecheck
DT=.04 SOUTH_ONLY=known,stranger node pace/offline.cjs whitecheck
node pace/clapper.cjs
DT=.04 IRON=clapper node pace/offline.cjs barrelcheck
DT=.064 TOUCH=1 PORTRAIT=1 IRON=clapper node pace/offline.cjs barrelcheck
DT=.04 IRON=undo node pace/offline.cjs barrelcheck
DT=.04 node pace/offline.cjs savecheck
```

先看木障后两人的手、脚和枪托，随后查手势被门柱挡住、过路人举手和放下武器的人横过射线。开枪试一试衣摆、屈膝后的裤脚、膝后空隙和挡在身前的木柱。沿石灯、西岸、东岭楼分别查只听到名字、手指和碎瓷是否在画面内、手势中断、折回旧路和唤走白马后的变化。打落宫门前的第一支长枪，拾枪后跟到提灯旁。按住布头，抬枪打断，再搭把手。分别核对没过前院时重来，以及过了前院到东阶再读档。

## 一声就应了

```sh
node pace/sole.cjs
node pace/stepcheck.cjs
node pace/spincheck.cjs
node pace/shelterlook.cjs
DT=.04 TOGGLE_PIN=low,first,third,away,sky node pace/offline.cjs cordcheck
node pace/patrol.cjs
node pace/answerpost.cjs
node pace/musket.cjs
DT=.04 CLOSE_COAT=1 node pace/offline.cjs clothcheck
DT=.064 TOUCH=1 PORTRAIT=1 WATCH_LINE=1 node pace/offline.cjs firelanecheck
node pace/cloudwatch.cjs
DT=.04 POWDER_POST=1 node pace/offline.cjs clothcheck
DT=.064 TOUCH=1 PORTRAIT=1 POWDER_POST=1 node pace/offline.cjs clothcheck
DT=.04 SMOKE_WRAP=1 node pace/offline.cjs clothcheck
DT=.064 TOUCH=1 PORTRAIT=1 SMOKE_WRAP=1 node pace/offline.cjs clothcheck
node pace/stealth.cjs
node pace/restpost.cjs
DT=.04 EAST=1 BARREL_REST=rest node pace/offline.cjs againcheck
DT=.064 TOUCH=1 PORTRAIT=1 EAST=1 BARREL_REST=rest node pace/offline.cjs againcheck
DT=.04 EAST=1 BARREL_REST=coat node pace/offline.cjs againcheck
DT=.064 TOUCH=1 PORTRAIT=1 EAST=1 BARREL_REST=coat node pace/offline.cjs againcheck
node pace/bridgecall.cjs
DT=.04 BRIDGE_CALL=walking,run,gate,leave,shot,break,ride node pace/offline.cjs roamcheck
DT=.064 TOUCH=1 PORTRAIT=1 BRIDGE_CALL=walking,run,gate,leave,shot,break,ride node pace/offline.cjs roamcheck
```

对照直行、吹哨后绕行、转回原路和中途开枪。再查木障前的脚步、同伴穿过射线时后排收枪、烟里答话和包扎。分别瞄东朝房竖起的枪管、衣襟和挡在前头的柱子，核对落枪归属。

## 半日假

```sh
node pace/paperboat.cjs
node pace/skimmer.cjs
node pace/stepnet.cjs
DT=.04 PAPER_BOAT=1 HENG=book node pace/offline.cjs poolcheck
DT=.064 TOUCH=1 PORTRAIT=1 PAPER_BOAT=1 HENG=away node pace/offline.cjs poolcheck
DT=.04 PAPER_BOAT=1 HENG=alarm node pace/offline.cjs poolcheck
DT=.04 CLOTH_REPLY=1 node pace/offline.cjs rearmcheck
```

纸船绕石碗、逆水、回到岸边，长竿擦边兜船。阿衡绕开顺子和马，惊走后返回。读信后离开、约好后离开、重新开水。举枪和只看风景不替玩家作答，游园不改战役存档。

## 看清第二杆枪

```sh
node pace/musket.cjs
DT=.04 OPEN_PACK=1 node pace/offline.cjs fightcheck
DT=.064 TOUCH=1 PORTRAIT=1 HEAR_NEXT='turn stay shoulder' node pace/offline.cjs rearmcheck
```

实走大宫门，检查装药时的视野、两人先后举枪、枪手换位、回看来处、手动转身与绕开地上落枪前的木箱。

## 马背上的红结

```sh
node pace/jump.cjs
node pace/landinglane.cjs
node pace/passing.cjs
BRASS_PIN=1 DT=.04 node pace/offline.cjs ramblecheck
BRASS_PIN=1 DT=.064 TOUCH=1 PORTRAIT=1 node pace/offline.cjs ramblecheck
```

从东石桥骑到木障前，举枪撤回绳圈，重新套住铜销。核对木板落下的高度、马的腾空和落地，比较落脚处有人与没人时的反应。

## 他还在装药

```sh
DT=.04 RETURN_FIRE='over late first shoulder wait load legacy cancel away' node pace/offline.cjs rearmcheck
DT=.064 TOUCH=1 PORTRAIT=1 RETURN_FIRE='over late first shoulder wait load legacy cancel away' node pace/offline.cjs rearmcheck
```

验证回头还击、放下瞄准后转向、隔板挡住、对面装完药、撤回操作、手动装填，以及两种触屏布局下的临时动作。

## 稳住这一枪

```sh
node pace/strength.cjs
DT=.04 FALL_RED=still node pace/offline.cjs clothcheck
DT=.064 TOUCH=1 PORTRAIT=1 FALL_RED=manual node pace/offline.cjs clothcheck
```

对照第一人称站稳时中枪、连续受击、压枪微调、手动关闭辅助和险境模式。再到宫门前捡三支枪，核对舆图上每个方向和剩余弹药。

## 从前院到东阶

```sh
node pace/collar.cjs
DT=.04 OPEN_SHOT=1 node pace/offline.cjs finecheck
DT=.04 PAST_POST=1 node pace/offline.cjs againcheck
DT=.04 ASK_BOTH=steps node pace/offline.cjs againcheck
DT=.064 TOUCH=1 PORTRAIT=1 ASK_BOTH=inside node pace/offline.cjs againcheck
```

拿前院的枪走进东朝房，分别试了先走向台阶和先进廊下。核对两人停步、放下武器、退开、枪弹去向和暂停页记录。也试过射中柱边的肩膀、只看见枪管和瞄在两人之间。

## 短铳拿去

```sh
DT=.04 EXCHANGE='turn0 turn-1.3 turn4.2 wait' node pace/offline.cjs exchangecheck
DT=.064 TOUCH=1 PORTRAIT=1 EXCHANGE='turn0 turn-1.3 hold wrap wait' node pace/offline.cjs exchangecheck
DT=.04 node pace/offline.cjs stonetradecheck
```

两枪打空后停步、继续过门和回头接枪都走了一遍。试过按住瞄准转向、伤后继续伸手、先裹伤和先接短铳，核对膛内弹、备弹和布条。

## 枪带上的布角

```sh
node pace/ownership.cjs
DT=.04 RETURN_HAND=1196 FRAY=1 node pace/offline.cjs comradecheck
DT=.064 TOUCH=1 PORTRAIT=1 RETURN_HAND=1196 FRAY=1 node pace/offline.cjs comradecheck
DT=.04 RETURN_HAND=1196 FRAY=rush node pace/offline.cjs comradecheck
```

独自接布后分别试过留下和拾走线膛枪。再入宫门，检查布角的位置、守兵看得见的东西、突然跑动和烟幕后反应。核对换枪时标记只跟着原枪。

## 那截白布

```sh
DT=.04 RETURN_HAND=1198.8 THROUGH=crouch node pace/offline.cjs comradecheck
DT=.064 TOUCH=1 PORTRAIT=1 RETURN_HAND=1198.8 THROUGH=bind node pace/offline.cjs comradecheck
DT=.04 RETURN_HAND=1198.8 THROUGH=fire node pace/offline.cjs comradecheck
```

给布后退出散骑，再从存档回来。分别观察举枪、放低枪口、蹲下、包扎、突然开火的结果，核对接布人、武器和布条记录。

## 从他身旁过去

```sh
DT=.04 ROAD_BEAT=opening LAMP_RUN=lane node pace/offline.cjs skycheck
DT=.064 TOUCH=1 PORTRAIT=1 SOLO_CLOTH=solo STEP_BACK="r1.1 l1.1 evade r1.1g" node pace/offline.cjs comradecheck
DT=.04 BELT_STEP=1 node pace/offline.cjs rearmcheck
```

从风灯落地走到门内，检查发觉、回头和让路的先后。抛布前侧移、闪避，观察捏在手里的白布。打空长枪后不举枪补射，检查拔枪时的放慢和取消。

## 他自己按住了

```sh
DT=.04 SOLO_CLOTH="solo decline silent" node pace/offline.cjs comradecheck
DT=.064 TOUCH=1 PORTRAIT=1 SOLO_CLOTH="solo decline silent" node pace/offline.cjs comradecheck
DT=.04 BARE_DOT="shoulder gate cancel load legacy hold wait signal late" node pace/offline.cjs rearmcheck
```

分开检查独自伸手、没有收到布、未被看见，以及放下长枪后用短铳还击、主动换枪和装填。检查布条、备弹和拾取计数。

## 先递到手心

```sh
DT=.04 FIRST_CLOTH=1 node pace/offline.cjs comradecheck
DT=.064 TOUCH=1 PORTRAIT=1 WATCH_HAND=1 node pace/offline.cjs comradecheck
DT=.04 AFTER_WAVE=take node pace/offline.cjs comradecheck
DT=.064 TOUCH=1 PORTRAIT=1 AFTER_WAVE=pass node pace/offline.cjs comradecheck
DT=.04 BY_BOOT=1 FROM_GATE=1 node pace/offline.cjs hoofcheck
```

检查伸手、回头、赶到、接布、松手和布落地后再次拾起。过了宫门再到北岸，沿着蹄印走过半步，检查身后与脚边的提示。

## 枪口前的人

```sh
node pace/around.cjs
DT=.04 FROM_HIP="wide end expire hold quick reverse off hard quiet" node pace/offline.cjs rearmcheck
DT=.064 TOUCH=1 PORTRAIT=1 FIND_RIFLE=1 node pace/offline.cjs rearmcheck
DT=.04 TOUCH=1 CROSSING_COATS=1 node pace/offline.cjs rearmcheck
```

检查两名士兵交错时袖口、肩膀和躯干分别挡住哪一枪，确认木障仍然挡弹。试过慢慢转身再补射、按住扳机、主动换枪、主动装填和从木箱侧面绕过去拾枪。

## 燕子过福海

```sh
node pace/swallow.cjs
node pace/twoboats.cjs
DT=.04 PAPER_BIRD=1 node pace/offline.cjs doorcheck
DT=.064 TOUCH=1 PORTRAIT=1 PAPER_BIRD=1 node pace/offline.cjs doorcheck
```

沿堤找到纸燕。分段放线、系住、牵起、收回和接线头。登船前后都能改主意。检查递到一半收回、接桨离开、看纸燕时回头、过渡后读档，确认已经听过的回答不会重播。

## 等他扣扳机

```sh
node pace/stepRoom.cjs
DT=.04 EVADE_GATE=1 node pace/offline.cjs countercheck
DT=.064 TOUCH=1 PORTRAIT=1 EVADE_GATE=1 node pace/offline.cjs countercheck
DT=.04 FIRST_BOARD=1 node pace/offline.cjs clothcheck
DT=.064 TOUCH=1 PORTRAIT=1 FIRST_BOARD=1 node pace/offline.cjs clothcheck
```

走到四处不同位置，按第一帧来枪信号分别等约 0.24、0.74、1.14 秒。检查横向距离、血量、来枪方向、是否开枪、收枪和装填时机。另两次收步后按 C。第一枪靠木板时核对提示。常规 clothcheck 另查木板两侧的红结方向和子弹落点。

## 衣领上那一寸

```sh
node pace/collar.cjs
```

按宫门前一次补射的距离、角度和收膝时刻，核对拔铳到发射之间的每一帧。另用多个射程、难度、触屏、辅助组合对比原来肩颈的轮廓，原本能打中的部位不丢，险境难度和帽檐上方不扩大。

## 蹄印向哪边去

```sh
node pace/turnback.cjs
node pace/hoof.cjs
node pace/coat.cjs
DT=.04 WAIT_AT_POST=1 node pace/offline.cjs lowcallcheck
DT=.064 TOUCH=1 PORTRAIT=1 WAIT_AT_POST=1 node pace/offline.cjs lowcallcheck
```

两种输入各试十个起身时机。上面两条过石阶的命令再加 BREATHING=1，分别试松开后等零秒、两秒、四秒再动身，共三十种组合。检验转身与回岗、台阶太窄、失去同伴、另起枪声和站到面前的差别。一次走到门下，保持原血量，不用开枪。

## 从哪扇门走

网页缓存可用 `node tools/loader_test.cjs --game` 检查。模拟一批六件慢写、连续多次迟到、读写挂起及额度不足。确认慢写恢复后整批入库，磁盘拒绝时仍能开局。只有通过校验的本游戏资源才会复用。

```sh
node pace/archroom.cjs
DT=.04 MIDDLE_ARCH=1 node pace/offline.cjs doorcheck
DT=.064 TOUCH=1 PORTRAIT=1 MIDDLE_ARCH=1 node pace/offline.cjs doorcheck
```

按正常动作从左右两侧跑入中门再原路出来，检查全程身位和方向。分别蹲下、举枪、跑向关着的门。另有不同步长、位置和朝向的碰撞检查。

## 等同伴让开

```sh
node pace/patrol.cjs
DT=.04 WATCH_LINE=1 node pace/offline.cjs firelanecheck
DT=.064 TOUCH=1 PORTRAIT=1 WATCH_LINE=1 node pace/offline.cjs firelanecheck
```

八条进场路线，记录士兵移动与朝向的夹角、穿过枪路时的枪托高度、提示和枪响。可加 DETAIL_LINE=1 查看动作顺序。距枪口不同的前后排、错层、蹲下、其他人仍在瞄准等用单独的位置检查覆盖。

## 从柱影里望出去

```sh
node pace/column.cjs
DT=.04 node pace/offline.cjs columncheck
WAIT_POST=1 DT=.04 node pace/offline.cjs columncheck
WAIT_POST=1 DT=.064 TOUCH=1 PORTRAIT=1 node pace/offline.cjs columncheck
```

手动探看、停稳探看各走五次桥头。检查未改变骑手和马的位置，第一人称与枪路保持独立。另测 12 个方向、6 种刷新频率、10 种遮挡和减少动态效果。

## 压住，再收手

```sh
TOUCH=1 PORTRAIT=1 node pace/offline.cjs sightcheck
TOUCH=1 node pace/offline.cjs sightcheck
TOUCH=1 PORTRAIT=1 DT=.064 node pace/offline.cjs clothcheck
```

练两把枪，核对举枪前后的准星。打空长枪后左右各划四种步长，从远端向两边来回修正，检查到边不停、原处松手、两手一起按和压边回收。再到宫门前试两人一前一后穿过枪路的情况。

## 趁碗还烫

```sh
node pace/ramblebook.cjs
DT=.04 RED_TIE=1 node pace/offline.cjs teacheck
DT=.064 TOUCH=1 PORTRAIT=1 RED_TIE=1 node pace/offline.cjs teacheck
DT=.04 MESSAGE=voice MISS_LETTER=1 node pace/offline.cjs bridgewordcheck
```

喝茶后换地点，开一枪收手，再次打开续装，换枪时核对备弹。检查西岸落包、归还口信和异常记录。每次在另一份战役进度存在时进入散骑。

## 宫门下的红绳

```sh
OPEN_PACK=1 node pace/offline.cjs fightcheck
TOUCH=1 PORTRAIT=1 OPEN_PACK=1 node pace/offline.cjs fightcheck
DT=.04 EXCHANGE=knot node pace/offline.cjs exchangecheck
TOUCH=1 PORTRAIT=1 DT=.064 EXCHANGE=knot node pace/offline.cjs exchangecheck
```

战役第一场交火，确认左袖、药包、倒药后四帧的可见位置。装到一半收手，缴枪或接短铳，核对枪膛、备弹和下一次装填。

## 先玩一段

```sh
DT=.04 FRONT_LEAF=1 EAST=1 node pace/offline.cjs againcheck
DT=.064 TOUCH=1 PORTRAIT=1 FRONT_LEAF=1 EAST=1 node pace/offline.cjs againcheck
```

占用原战役存档。从首页上马或到福海，回到首页切去剧情重演，再进宫门练枪。退出后核对位置、余弹、插画、旧档与两场战果。

## 东朝房的脚步

```sh
node pace/brushend.cjs
node pace/offline.cjs sightcheck
DT=.04 EAST=1 node pace/offline.cjs againcheck
DT=.064 TOUCH=1 PORTRAIT=1 EAST=1 node pace/offline.cjs againcheck
```

前院三枪，捡枪过门，回头选东朝房，用缴来的枪再打两枪。核对两场的记录、余弹、地上的枪、重来和两份原档。单测另查木障角度、跨步距离、正面停步和两侧空位。

## 袖里的一包

```sh
DT=.04 PACKET=1 node pace/offline.cjs againcheck
DT=.064 TOUCH=1 PORTRAIT=1 PACKET=1 node pace/offline.cjs againcheck
```

向空处连开两枪，开包、收手、换枪、续装。满弹重来后试长按装两把，中途收回已经装好的那一把。保留两份原有进度。

## 他转开了

```sh
node pace/patrol.cjs
DT=.04 LAMP_RUN=lane ROAD_BEAT=pause node pace/offline.cjs skycheck
DT=.064 TOUCH=1 PORTRAIT=1 LAMP_RUN=lane ROAD_BEAT=linger node pace/offline.cjs skycheck
```

让第二片碎瓷落在木障前。看到身后有人转头，等读完字再松手。也试试在起步前多等三四秒，检查守兵示警、手势和已开火时的指引。

## 让一让肩

```sh
DT=.04 node pace/offline.cjs seatturncheck
DT=.064 TOUCH=1 PORTRAIT=1 node pace/offline.cjs seatturncheck
```

第十六章两人同乘时来回越过肩线。分开核对持枪手、枪托和后座的距离，避墙时单列，最后在换肩中途开火。

## 柱边半步

```sh
node pace/column.cjs
DT=.04 node pace/offline.cjs columncheck
DT=.064 TOUCH=1 PORTRAIT=1 node pace/offline.cjs columncheck
```

六种帧率、十二个朝向，抽查窄柱、整墙、门、枪口和侧面没有空间的情形。再骑到桥头，错开第一声枪响，回身瞄准，核对马的位置、准星和射击记录。

## 在这儿等我

```sh
node pace/horsepath.cjs
DT=.04 node pace/offline.cjs signcheck
DT=.064 TOUCH=1 PORTRAIT=1 node pace/offline.cjs signcheck
```

十五种帧率，两侧绕开隔墙，有拒唤和第二次叫回。另在杏花春馆实走六次，靠近、留马、反向走回桥头。核对守兵的调查点、实际走出的距离、马的位置、体力和随身记录。相隔约三十三米时有无杏哨各走一趟。

## 缺口的杏核哨

```sh
node pace/pit.cjs
DT=.04 node pace/offline.cjs pitcheck
DT=.064 TOUCH=1 PORTRAIT=1 node pace/offline.cjs pitcheck
```

未取画的第四版存档走到第五章，蹲行、站立、走过未取、取后唤马，核验背包、存档和体力。另测临界距离、受惊、紧急呼唤和翻页的各个顺序。

## 贴栏过桥

```sh
node pace/rail.cjs
DT=.04 node pace/offline.cjs railcheck
DT=.064 TOUCH=1 PORTRAIT=1 node pace/offline.cjs railcheck
```

正对墙、斜蹭拐角、贴住柱脚后再起步。第四章旧进度，键鼠、竖屏用二十种朝向走到桥头，核对途中停顿、体力、用弹和下桥位置。另用收画测试接到下一章。

## 灯架下的画

```sh
node pace/search.cjs
node pace/postlane.cjs
DT=.04 node pace/offline.cjs sheetcheck
DT=.064 TOUCH=1 PORTRAIT=1 node pace/offline.cjs sheetcheck
```

先查墙角可见处、死路、原路返回和被打断之后重新出发。第四章从旧进度过桥，在不同位置投掷瓷片、等待、沿岸过去。查验画轴落地、收画和留在原地两种选择，读下一章的进度，与体力、备弹和开枪次数一起核对。

## 再叫一声，枣红

```sh
node pace/inspection.cjs
DT=.04 node pace/offline.cjs lowcallcheck
DT=.064 TOUCH=1 PORTRAIT=1 node pace/offline.cjs lowcallcheck
```

第一个人走近察看时，检查同伴还在做什么。试试身后、隔墙、半道被打断和绕开两人的脚。第五章用旧档步行到廊边，在不同距离叫马，伏地再叫，按屏幕提示等待约 0.2 至 1.6 秒后起身，走到下一处。分别记录到廊边和离开的体力、开枪次数及装填提示。

## 擦肩

```sh
node pace/sleeves.cjs
node pace/passing.cjs
node pace/footroom.cjs
DT=.04 node pace/offline.cjs brushcheck
DT=.064 TOUCH=1 PORTRAIT=1 node pace/offline.cjs brushcheck
```

正面贴近，窄路退出。七档马速下检查落脚、收枪、停马和拐弯。让巡兵从不同角度绕过倒地的守卫，再从第五章存档步行到廊外，检查擦肩时转向第一下碰到的地方，走过后仍会朝声音走去。

## 右后掌

```sh
DT=.064 node pace/offline.cjs hoofcheck
DT=.064 TOUCH=1 PORTRAIT=1 THIRD=1 node pace/offline.cjs hoofcheck
DT=.064 THIRD=1 node pace/offline.cjs shoalcheck
DT=.064 TOUCH=1 PORTRAIT=1 node pace/offline.cjs shoalcheck
```

背对蹄印蹲下，再转身看脚下。沿北岸步行绕过石栏，直接点提示解缰。检查没有偷偷选路，存档仍从东石桥接下去。桥面和两桥之间的横栏前不能下水，开阔草岸可以。检查屏气、主动上岸、自动换气和紧接着的一枪。

## 三座桥

```sh
DT=.064 ARCHES=left,right,middle,still,aside,north node pace/offline.cjs crossingcheck
DT=.064 TOUCH=1 PORTRAIT=1 ARCHES=north,left,right,still node pace/offline.cjs crossingcheck
DT=.04 SWEEP_LOAD=wait node pace/offline.cjs snagcheck
DT=.064 TOUCH=1 PORTRAIT=1 SWEEP_LOAD=past node pace/offline.cjs snagcheck
```

从门前走到桥上，检查收队、换桥、目光、间距和两边的门洞。转开视角再望回来，检查所有人过河。走出院子，等倒计时继续走，在北岸选择寻马后再取消。捡枪后停步，另有 raise、owner 验证重新举枪和主动装填。

## 不必勒马

```sh
node pace/musket.cjs
node pace/roads.cjs
DT=.044 CHECK_WINDOW=1 node pace/offline.cjs glancecheck
TOUCH=1 PORTRAIT=1 DT=.064 LOOK=run node pace/offline.cjs glancecheck
TOUCH=1 PORTRAIT=1 DT=.064 LOOK=foot CHECK_WINDOW=1 node pace/offline.cjs glancecheck
```

从东石桥看向宫门以外，让守兵从后面开枪。保持前进，看朝向和脚下行进的方向，再停步起步。另有 late、cancel 检查枪响后回看和自己接手。观察两人轮换瞄准、装填和枪弹在途时的提示。远处人物细节按画面所占高度切换，检查横竖屏、放大和拍照。

## 他回头的时候

```sh
node pace/inquiry.cjs
for test in left wait reverse middle twice twiceLeft
do
  DT=.064 ROAD_BEAT=$test LAMP_RUN=lane node pace/offline.cjs skycheck
  TOUCH=1 PORTRAIT=1 DT=.064 ROAD_BEAT=$test LAMP_RUN=lane node pace/offline.cjs skycheck
done
```

让提灯的人走到左右两边。读完话再走，第二次扔完停一停，查探的人要动身，两人留在路口。朝相反方向扔，留意提示是否随之换边。往中间扔，硬走会惊动人。若等到对方回看或折返，再扔一次也能走通。检查有无遮挡、六种帧率、换人和取消时的目光。

## 枣红认得茶担

```sh
for test in hurt load stay lost decline
do
  DT=.05 CUP_TRIP=$test node pace/offline.cjs ramblecheck
  TOUCH=1 PORTRAIT=1 DT=.064 CUP_TRIP=$test node pace/offline.cjs ramblecheck
done
```

从宫门撤回，试裹伤、松手、喝茶、留在摊前、离开后再回、倒地求助和放下茶碗直接回原处。在海晏堂把备弹用到五发，再去添一碗。比较两次续玩的位置、坐骑、视角、体力和弹药。

## 枪里还有一发

```sh
DT=.04 TRACK_COAT=1 node pace/offline.cjs rearmcheck
TOUCH=1 PORTRAIT=1 DT=.064 TRACK_COAT=1 node pace/offline.cjs rearmcheck
DT=.04 HALL=1 node pace/offline.cjs followcheck
TOUCH=1 PORTRAIT=1 DT=.064 HALL=1 node pace/offline.cjs followcheck
for test in fire hold busy cancel reload switch near
do
  DT=.04 SWEEP_LOAD=$test node pace/offline.cjs snagcheck
  TOUCH=1 PORTRAIT=1 DT=.064 SWEEP_LOAD=$test node pace/offline.cjs snagcheck
done
```

从宫门口走进去，举枪、放低再举起。停住准星，对照交错的两人和单独的一人。再让一人放下枪，用短铳打另一人，取第一支枪，打空，换回短铳去取第二包。核对短铳装填中、主动装填、按住没松、补射收手和自己换枪。最后追到两三米，试接枪开火、转身、格挡、挥击。正打算换枪的那一瞬再举手挡，短铳膛里仍有子弹。

## 再扔一片

```sh
for test in 1 shade stay still step lane alone fire flee sun
do
  DT=.04 LAMP_RUN=$test node pace/offline.cjs skycheck
  DT=.064 TOUCH=1 PORTRAIT=1 LAMP_RUN=$test node pace/offline.cjs skycheck
done
```

核对地上真正照亮的范围、枪口和扔出时的灯位、失手后的响动。沿同一侧走进前院，两片碎瓷能引开巡兵，少扔第二片会惊动。单查枪声、后撤和换天色。进场前后对比战役旧档。

## 第二下扳机

```sh
DT=.04 FROM_HIP=all node pace/offline.cjs rearmcheck
DT=.064 TOUCH=1 PORTRAIT=1 FROM_HIP=all node pace/offline.cjs rearmcheck
DT=.04 LOWER_HAND=1 node pace/offline.cjs clothcheck
DT=.064 TOUCH=1 PORTRAIT=1 LOWER_HAND=1 node pace/offline.cjs clothcheck
```

从宫门外走进来。二十种操作包括第一枪或第二枪打空、按住、重复点按、临近结束和主动放弃，核对两把枪、备弹、亮边、计时和准星。对着木障再走一遍，追踪挥手的人何时迈步、退进掩体、探头、举枪和开火。

## 打上去的那一枪

```sh
DT=.04 PRESS_AT_FLASH=iron node pace/offline.cjs clothcheck
DT=.064 TOUCH=1 PORTRAIT=1 PRESS_AT_FLASH=shoulder node pace/offline.cjs clothcheck
DT=.064 TOUCH=1 PORTRAIT=1 node pace/offline.cjs clothcheck
```

从敌方枪口出火起计时。在换枪中受伤，核对镜头、生命、弹药和真实命中。另有 correct、air、turn、lower、manual、late 分别验证改瞄、射空、转身、收枪、关稳枪和先受伤。木障两边各试一次，打板、装填、转向红结、打断再看划痕落到哪一块板上。

## 一个在宫门，一个在西岸

```sh
node pace/ramblebook.cjs
DT=.04 node pace/offline.cjs stonetradecheck
MESSAGE=ask DT=.04 node pace/offline.cjs bridgewordcheck
MESSAGE=iron DT=.04 node pace/offline.cjs bridgewordcheck
MESSAGE=voice MOUNT_LETTER=1 TOUCH=1 PORTRAIT=1 DT=.064 node pace/offline.cjs bridgewordcheck
MESSAGE=voice MISS_LETTER=1 DT=.04 node pace/offline.cjs bridgewordcheck
```

两端出发，步行或骑马，单独验证老兵举手、递包、接住后加弹、途中举枪落地和续玩拾取。返回宫门核对杨九的回话、散骑起点和战役记录。

## 铳柄上两道刻痕

```sh
node pace/relief.cjs
DT=.04 node pace/offline.cjs exchangecheck
TOUCH=1 PORTRAIT=1 DT=.064 node pace/offline.cjs exchangecheck
```

沿两侧木箱检查侍卫从不同位置赶到同伴身边的路线。两枪打空后分别换枪、装自己的枪、转身、从头尾两端救人问路。核对接枪后第三枪、纸背、读档、正常导出与损坏记录。再将两份换枪记录作为北坡起点，检查重逢的来人和台词。

## 等他露出枪管

```sh
node pace/sideview.cjs
DT=.04 node pace/offline.cjs flankcheck
TOUCH=1 PORTRAIT=1 DT=.064 node pace/offline.cjs flankcheck
DT=.04 node pace/offline.cjs rearmcheck
TOUCH=1 PORTRAIT=1 DT=.064 node pace/offline.cjs rearmcheck
CASES=graze DT=.04 node pace/offline.cjs rearmcheck
CASES=linger DT=.04 node pace/offline.cjs rearmcheck
```

移动到木障斜侧，核对装填手收枪、迈步和隐蔽的次序，遮住侧面视线再试一次。等待衣袖完全藏住，打中枪管，检查拾取后的持枪和备弹。再试瞄偏、转到红结、有人横穿瞄线、原枪装填、放下枪又举起、明确撤回和旧设置。垂枪受击的两组从同一开局分别起步，核对三秒内再举枪，以及原来的时限过去后只装原枪。

## 木板边的袖口

```sh
node pace/woodshot.cjs
DT=.04 node pace/offline.cjs clothcheck
TOUCH=1 PORTRAIT=1 DT=.064 node pace/offline.cjs clothcheck
```

从宫门前起步，斜向观察时直接瞄准，中路观察时按左右提示微调，停住一会儿再扣扳机。两枪都要对上，短铳只扣膛内一发。再把准星分别留在木板上和移到红结上，前者红结不掉、后者木障落下，两者都不伤及后方的装填手。另核肩后视角和没有红结的木箱。把木障整体抬高、转动和翻转，检查从正反面经过各层横板的枪路以及掉落期间的角点。

## 谁没回头

```sh
node pace/inquiry.cjs
node pace/ramblebook.cjs
LAMP_RUN=1 DT=.04 node pace/offline.cjs skycheck
TOUCH=1 PORTRAIT=1 LAMP_RUN=1 DT=.064 node pace/offline.cjs skycheck
PALM_RUN=1 DT=.064 node pace/offline.cjs skycheck
TOUCH=1 PORTRAIT=1 PALM_RUN=1 DT=.064 node pace/offline.cjs skycheck
ROAD_SHOT=pause DT=.064 node pace/offline.cjs mercycheck
TOUCH=1 PORTRAIT=1 ROAD_SHOT=read DT=.064 node pace/offline.cjs mercycheck
```

检查提灯人的落脚方向、手指与提环位置、灯影实际落在地面的位置。沿石板蹲行，分别试收手、听完离开、暂停再进、掷瓷后回访。核对离手那帧的位置、方向和大小，落地前不触发查探，查探只派一人。另在宫门口等待对方说话，核对视角未偏离及首枪可用。

## 等衣襟过来

```sh
node pace/ramblebook.cjs
node pace/offline.cjs loadcheck
DT=.04 LONG_AIM=1 node pace/offline.cjs finecheck
TOUCH=1 PORTRAIT=1 DT=.064 LONG_AIM=1 node pace/offline.cjs finecheck
```

从大宫门出发，两种视角分别抬头、读档、重新选出发点，看巡兵从门洞里经过。用开火前画面上实际可见的准星试射。对照两根门柱、瞄空、短铳、松手转向、关闭微调和险境，检查旁人的状态和战役进度。

## 田叔的肩膀

```sh
node pace/ramblebook.cjs
DT=.04 node pace/offline.cjs poolcheck
DT=.04 OLD_DAY=2 OVER_SHOULDER=1 CUT_SHORT=1 node pace/offline.cjs poolcheck
TOUCH=1 PORTRAIT=1 DT=.064 REDUCE=1 OLD_DAY=2 node pace/offline.cjs poolcheck
DT=.04 node pace/offline.cjs skycheck
TOUCH=1 PORTRAIT=1 DT=.064 node pace/offline.cjs skycheck
```

两种视角分别看十二路和齐喷，检查歇水、转头、举枪和上马。减弱动态效果时保留对话和手记。读回天色和午马，对照换天色前后的弹药、时间、哨兵状态和战役存档。

## 隔着朱门

```sh
node pace/hinges.cjs
node pace/patrol.cjs
DT=.04 node pace/offline.cjs doorcheck
PANELS=3quietringthroughpalm,3quietringnextraise,3quietringnext,2quietringsoon,0quietringother,0quietringarch DT=.04 node pace/offline.cjs doorcheck
PANELS=0quietringthroughpalm,0quietringnextraise,0quietringnext,1quietringsoon,3quietringother,3quietringarch TOUCH=1 PORTRAIT=1 DT=.064 node pace/offline.cjs doorcheck
```

同一人回敲、看门缝、给门让路。两种方向都要能在原门和相邻门擦身经过。提前推门、改走远端和中路时，近处回敲的信号不应跟过去。核对门扇保存、手指接触、旧档、突然举枪、视线遮挡与转身速度。

## 马背上的第三枪

```sh
SADDLE_LONG=trio DT=.04 node pace/offline.cjs snagcheck
SADDLE_LONG=lower TOUCH=1 PORTRAIT=1 DT=.064 node pace/offline.cjs snagcheck
```

从宫门进，实际缴获、装填、挂枪。按住扳机不连发。核对松开瞄准后膛内弹还在以及换枪前后的弹数。

## 鞍边还挂着一支

```sh
SADDLE_LONG=1 DT=.04 node pace/offline.cjs snagcheck
SADDLE_LONG=1 DT=.04 TOUCH=1 PORTRAIT=1 node pace/offline.cjs snagcheck
node pace/offline.cjs savecheck
```

在宫门放下两支真枪，找回枣红，回头挑枪、挂枪，打断装填再抽枪。检查弹袋、手里的长枪、短铳和鞍边那一发。

## 手松两下

```sh
DT=.04 node pace/offline.cjs ninthcheck
DT=.064 TOUCH=1 PORTRAIT=1 node pace/offline.cjs ninthcheck
```

从宫门带回三种过往，读旧档和损坏的口信。核对杨九抬手两次，老兵停步、还礼、举枪与转身打断。到接秀山房读回两页记录。

## 先去接它

```sh
DT=.04 node pace/offline.cjs ninthcheck
DT=.064 TOUCH=1 PORTRAIT=1 node pace/offline.cjs ninthcheck
```

经过停步、放低枪口、照看杨九，在交接中途选路、取消、再选。看完对白往东，在桥边解缰，再核对随行簿与读档。

## 抬手就响

```sh
DT=.04 node pace/offline.cjs followcheck
TOUCH=1 PORTRAIT=1 DT=.04 node pace/offline.cjs followcheck
TOUCH=1 PORTRAIT=1 DT=.064 node pace/offline.cjs followcheck
```

逐帧检查慢动作里的短铳补射。检查前一帧尚有一发，开火那一帧扣一发，途中取消能保住子弹。

## 灯往水上去了

```sh
BLUE_JAR=1 DT=.052 node pace/offline.cjs paintcheck
BLUE_JAR=1 DT=.052 TOUCH=1 PORTRAIT=1 node pace/offline.cjs paintcheck
```

从堤岸存档走到福海。检查石子和蓝瓷落水前后的视线、侧身、搜索时间、第二次投掷、灯下藏身、绳头和随行簿。

## 留住这一线

```sh
CARRY_SIGHT=1 DT=.04 node pace/offline.cjs finecheck
CARRY_SIGHT=1 DT=.04 TOUCH=1 PORTRAIT=1 node pace/offline.cjs finecheck
```

宫门照常开第一枪。第二枪压袖、留白和主动转向，逐次看弹着和余弹，复核战役与散骑两份存档。

## 再招一下手

```sh
BLUE_JAR=1 DT=.052 node pace/offline.cjs paintcheck
BLUE_JAR=1 DT=.052 TOUCH=1 PORTRAIT=1 node pace/offline.cjs paintcheck
```

用上一章亲自打过枪、招过手的存档测试桥头回应。核对叫人、独自射击、半路出手、最后一刻招手，以及放过副捻等做法。试走到桥脚剪主捻，重新打开检查两章记录。

## 第十声

```sh
node pace/moments.cjs
SHUTTER=1 DT=.052 node pace/offline.cjs paintcheck
SHUTTER=1 DT=.052 TOUCH=1 PORTRAIT=1 node pace/offline.cjs paintcheck
```

在第七章用原有存档接近矮墙。验证遮挡和枪响前后的弹道，独走、半道招手和抵达下一处时保存的选择。

## 铜钟停了

```sh
node pace/plunder.cjs
WALK_IN=1 DT=.052 node pace/offline.cjs paintcheck
WALK_IN=1 DT=.052 TOUCH=1 PORTRAIT=1 node pace/offline.cjs paintcheck
```

检验手与物件接触、头肩和脚尖的朝向，分别检查持续移动、停下、遮挡和低身。再从旧档徒步接近碧桐西廊的钟架，比较四种反应和首次举枪的时间。低身再近几步，等查探脚步的士兵走回钟架，信号从返回原处变为搜掠，第十下必须能响。

## 跟上那一步

```sh
node pace/catchup.cjs
CARRY_SIGHT=1 DT=.04 node pace/offline.cjs finecheck
CARRY_SIGHT=1 DT=.04 TOUCH=1 PORTRAIT=1 node pace/offline.cjs finecheck
```

先打碎木片，迫使守兵离开木障，换短枪。测他跨出准星后镜头没动、枪口短暂跟上。确认第一枪只打中木头，第二枪命中士兵，两份存档保持原样。

## 换只脚

```sh
node pace/spincheck.cjs
node pace/stepcheck.cjs
BOOT_TEST=1 node pace/offline.cjs fightcheck
BOOT_TEST=1 TOUCH=1 PORTRAIT=1 node pace/offline.cjs fightcheck
GAIT=1 INPUTS=1 DT=.052 node pace/offline.cjs tactical
```

检查慢转、原地掉头、转身接跑、坡路、双靴是否一起离地。宫门实战按模型脚底采样，另一组只看全程的行走方向。战术路线中途从菜单读回路标，保留读档前后的不同站位，另列读档换位。伤员由同伴拖行也单独统计。

## 枪背上的字

```sh
node pace/ownership.cjs
node pace/offline.cjs loadcheck
NAMES=listen DT=.04 node pace/offline.cjs answercheck
```

检查三人的记号，接枪、拾枪、后来收弹、姓名尚未听到、旧档和无效的原主。实际用两种画幅轮流抬起每一把枪，检查铁盖翻转、刻字尺寸和换回没有记号的旧枪。经宫门、西配房到存档点，退出后重进。

## 等你开口

```sh
node pace/intercession.cjs
ANSWER_TIME=accept,turn,expire,fire DT=.064 node pace/offline.cjs mercycheck
ANSWER_TIME=accept,expire DT=.04 LEVEL=0 node pace/offline.cjs mercycheck
ANSWER_TIME=accept,turn,expire,fire TOUCH=1 PORTRAIT=1 LEVEL=0 DT=.064 node pace/offline.cjs mercycheck
```

先让同伴实际应声。计时从应声时开始，核对装填、视角、血量、子弹和等待人数。接枪、松开、过期和继续开火逐项重来。低强度通过设置按钮切换，读回选项再进门。

## 他倒了

```sh
node pace/ranks.cjs
BREAK_LINE=4 DT=.064 node pace/offline.cjs mercycheck
BREAK_LINE=2 DT=.04 node pace/offline.cjs mercycheck
BREAK_LINE=4 TOUCH=1 PORTRAIT=1 HANDSET=1 DT=.064 node pace/offline.cjs mercycheck
RANKS=check INPUTS=1 DT=.064 UNTIL=37 node pace/offline.cjs tactical
```

936 组转身、听觉、手势、方向、打断和帧率测试。在宫门前院瞄住不同的人开一枪，观察转身、报信、点头、恢复移动与射击。检查手腕与枪托、头部、地面的实际相对位置。继续走过西夹道与临湖东桥，记录随行士兵听声和亲眼看见领队倒下时各自的反应。

## 伸手就拿

```sh
REACH_GUN=well DT=.04 node pace/offline.cjs mercycheck
BESIDE=1 REACH_GUN=hurt,tend,moving,one,prompt,back,pause,fire,aim,lost,blink,late DT=.064 node pace/offline.cjs mercycheck
READ_GRIP=ask DT=.04 TOUCH=1 node pace/offline.cjs mercycheck
TOGGLE=1 BESIDE=1 REACH_GUN=tend,one DT=.064 node pace/offline.cjs mercycheck
```

从宫门外跑进院子，分两边找守兵。在场内实际交涉、拾枪、包扎及中断。逐项检查体力、布条、枪弹数、空枪和撤回。满血时按下即取，带到下一处退出再继续。后退试验在松开之前确认已经走出同一把枪的拾取范围。

## 收摊我就来

```sh
node pace/tinker.cjs
HOMECALL=1 DT=.064 node pace/offline.cjs teacheck
HOMECALL=1 TOUCH=1 PORTRAIT=1 DT=.064 node pace/offline.cjs teacheck
```

从未修的碗走起，按两种输入重走河堤、柳荫、渡口和桥头。途中退出再接上，校验独立存档、茶罐下的纸条、茶壶不凭空动、铜匠只出现一次、两次落锤接触铜钉、访客返程、炉火和两种选择。往返查六万余个地面点，另测八种步长、迎面挡路、附近开火和远处赶路。

## 留出视野

```sh
DT=.04 node pace/offline.cjs followcheck
DT=.064 TOUCH=1 PORTRAIT=1 node pace/offline.cjs followcheck
node pace/offline.cjs firelanecheck
```

两种输入各试 28 组，检查第二枪、取消、按住、骑行、原枪装填和把提示切回准星。木板挡住枪口时仍要在准星附近提醒。浏览器里从「再闯宫门」举枪，检查第一枪后、补射后和手动装填的对白、准星、开火键和提示位置。小屏再用特大字幕走一遍。

## 把枪搁下

```sh
BESIDE=1 DT=.05 node pace/offline.cjs mercycheck
BESIDE=1 TOUCH=1 PORTRAIT=1 DT=.064 node pace/offline.cjs mercycheck
node pace/offline.cjs snagcheck
```

找前院贴箱的左哨，观察举手时肩到腕的距离、枪和木板的间距、落点与拾取。下一路标续档，检查备弹和放行手记。另用整支枪检查 16 个朝向、三档步长、空地和堵住的通道。再换 864 种蹲姿、站位、装填和距离组合，检查枪托与枪管在松手、落地和滑行时的轨迹。

## 木障另一边

```sh
node pace/edge.cjs
node pace/behindboard.cjs
DT=.05 node pace/offline.cjs edgecheck
TOUCH=1 PORTRAIT=1 DT=.064 node pace/offline.cjs edgecheck
```

左右两侧、八个朝向、三种步长下的 816 组情况，检查站定回头、向前迈步、路口被占、迎面枪口、身边同伴和已在瞄准的守兵。单局实弹只打左哨木板，核对打木未伤人、旁人没有跟着换边、靴声方向、露身后停步举枪、退回装填和重来。

## 再闯宫门

```sh
node pace/ramblebook.cjs
DT=.04 node pace/offline.cjs againcheck
TOUCH=1 PORTRAIT=1 DT=.064 node pace/offline.cjs againcheck
node pace/offline.cjs firelanecheck
```

在已有两个存档的情况下开启前院，切换视角 13 次，比较远处石墙上一点与准星的距离。首发、暂停重来、不还击穿院、击退三人、捡枪、负伤点满弹重来和回到旧存档分开检查。隔板测试从第一人称切到肩后，低处实弹仍会被挡住。

## 桥边的米粒

```sh
node pace/hound.cjs
DT=.05 node pace/offline.cjs dogcheck
COME=1 TOUCH=1 PORTRAIT=1 DT=.064 node pace/offline.cjs dogcheck
```

在平地改变来人的站位、骑乘状态、是否携碗与刷新间隔，共走 216 次。另从东石桥出发，跟到柳荫茶担。一次迎上去蹲下，一次原地等它过来。逐帧核对落脚、步距、闻手和转身。检查喝茶、离开后重返、枪声和散骑与战役的存档隔离。

## 长枪脱手

```sh
for IRON in meet still away word
do
  IRON="$IRON" DT=.05 node pace/offline.cjs barrelcheck
done
for IRON in fire word still
do
  TOUCH=1 PORTRAIT=1 IRON="$IRON" DT=.064 node pace/offline.cjs barrelcheck
done
```

追踪实际枪管的位置，依次测试击落后拾取、在准星上停留、移开再打与不开枪缴械。核对拾取数、弹药、回到存档点及跨章再相认。另走一遍物件和红结，遮挡时拦住子弹。

## 走近才见

```sh
node pace/offline.cjs detailcheck
```

逐栋检查近景，核对碰撞、树位、台基与阴影。检查从远处去、原地停、回头再来和同帧出现多栋的情况，细部只建一遍。修改建筑后将重建的数据输出到临时文件（`node pace/offline.cjs detailcheck /tmp/garden-detail.zlib`），对比确认后替换 garden/assets/detail.zlib 并重新打包。

## 这一发偏高

```sh
node pace/offline.cjs targetcheck
TOUCH=1 PORTRAIT=1 DT=.064 node pace/offline.cjs targetcheck
node pace/offline.cjs inputcheck
```

实景十个落点核对靶心、斜面、上下左右、靶边落空与远离靶面的空枪。核对纸上弹孔、方向、分数、暂停、续装、两枪补射。另打完十五靶检查计分、重开和存档隔离。

## 手到腰间

```sh
node pace/musket.cjs
DT=.04 node pace/offline.cjs followcheck
TOUCH=1 PORTRAIT=1 DT=.064 node pace/offline.cjs followcheck
```

长枪余烟中举起短铳，核对手到腰间之前、之后的出枪时间。键鼠、触屏各 28 组，含马上换手、换枪、取消和装填。松手、转身都不额外扣弹。

## 举起空手

```sh
node pace/patrol.cjs
DT=.04 node pace/offline.cjs replycheck
TOUCH=1 PORTRAIT=1 DT=.064 node pace/offline.cjs replycheck
```

108 组答话核对等手势、失去视线、转身、烟幕和临时还击。键鼠和触屏分别从宫门外动身，停步、行进中举手到石板旁。另测转开、举枪和开火，核对枪数、生命、姿势与撤退时机。

## 托住门环

```sh
node pace/hinges.cjs
DT=.04 node pace/offline.cjs doorcheck
TOUCH=1 PORTRAIT=1 DT=.04 node pace/offline.cjs doorcheck
```

从大宫门口实走，四扇分别测普通推门、轻推、回头推。推开后立刻避到墙后，核对木障前哨兵听到的声响与查找目标。最后一趟从已开朱门穿过、见到伤兵、续档和导入旧档。独立测试另查门后有人的停转与角度恢复。

## 一枪托

```sh
node pace/stealth.cjs
TOGGLE_PIN=stock,away,third,sky,low DT=.04 node pace/offline.cjs cordcheck
TOUCH=1 PORTRAIT=1 TOGGLE_PIN=stock,away,third,sky,low DT=.04 node pace/offline.cjs cordcheck
node pace/offline.cjs cordcheck
```

从大宫门外走到红结跟前，检查远处挥空、转身、仰头、肩后视角、蹲行。核对实际落板、枪弹计数、守兵生命和查找声响的位置。最后一组仍然使用长枪打断红结。

## 两只拇指

```sh
TOUCH=1 PORTRAIT=1 node pace/offline.cjs sightcheck
TOUCH=1 PORTRAIT=1 DT=.064 node pace/offline.cjs followcheck
DT=.04 node pace/offline.cjs followcheck
```

先用鼠标打完训练靶，再从窗口捕获阶段开始派发触摸事件。按住瞄准滑动，检查手指轻颤、第二根手指、滑出、手势取消、先抬左右任一只手、双键同时击发。浏览器中另从宫门正面靠近，看到射击键的金边再扣扳机，分别转向左右的岗哨。检查 320×568 和 568×320 小屏。

## 回到准星

```sh
node pace/offline.cjs sightcheck
TOUCH=1 PORTRAIT=1 node pace/offline.cjs sightcheck
```

把菜单的 529、−139 像素位移和后面的微调分开。反复移入窗口，检查小幅调整、大幅转身和两键拖动。接着不动鼠标，在十五米靶分别用长短枪举枪、击发。另在浏览器试右键拖出窗口、回到第二名士兵身上再补射。

## 各自的名字

```sh
for kind in listen quiet walk
do
  DT=.04 NAMES=$kind node pace/offline.cjs answercheck
done
TOUCH=1 PORTRAIT=1 DT=.04 NAMES=aim node pace/offline.cjs answercheck
```

把宫门听到的名字和西配房见到的人分开核对。走远、举枪都能中止，等重新说全才记在存档。重开后过桥。旧档缺两项仍能导入，调换姓名、把听见的人当成面前的人都要拒收。

## 就在手边

```sh
for case in slow cancel exit wrap turn
do
  DT=.04 TOUCH=1 READ_GRIP=$case node pace/offline.cjs mercycheck
done
```

滑指取消、收起瞄准、按下后走远，检查原目标和地上那支枪。受伤时长按包扎消耗一块布，完成后再拾枪。核对侍卫走近时交互键的归属。手机横竖屏在第一人称和肩后视角下都要能点中。

## 先别打

```sh
node pace/intercession.cjs
PICK_AT_GATE=early DT=.064 node pace/offline.cjs mercycheck
PICK_AT_GATE=last DT=.064 TOUCH=1 PORTRAIT=1 node pace/offline.cjs mercycheck
ROAD_SHOT=sight DT=.064 node pace/offline.cjs mercycheck
ROAD_SHOT=shoulder DT=.064 TOUCH=1 PORTRAIT=1 node pace/offline.cjs mercycheck
DT=.04 READ_GRIP=slow node pace/offline.cjs mercycheck
DT=.04 TOUCH=1 READ_GRIP=slow node pace/offline.cjs mercycheck
node pace/offline.cjs mercycheck
```

大宫门确认呼名、转头、看见掌心、回话依次发生，见到信号的人没有补枪。模拟 16 个朝向和 4 个帧率。用实际烟幕和木板再测单手和双手，确保空手前的听声不会直接触发停火，已经瞄定的射击不受呼喊影响。

## 接了就走

```sh
node pace/morale.cjs
DT=.04 READ_GRIP=slow node pace/offline.cjs mercycheck
DT=.04 TOUCH=1 READ_GRIP=slow node pace/offline.cjs mercycheck
DT=.04 READ_GRIP=aim node pace/offline.cjs mercycheck
```

守兵看到同伴放枪，等 2.83 秒再走，走近再等 2.2 秒。核对从落枪到拾起后退开的一小段时间里，这两名士兵没有开火，枪弹和体力对得上。再测重新瞄准、视线中断、换一把枪、绕回原位和险境强度。

## 看他的手

```sh
node pace/morale.cjs
node pace/behindboard.cjs
node pace/offline.cjs mercycheck
TOUCH=1 PORTRAIT=1 node pace/offline.cjs mercycheck
DT=.04 HIDE_LANE=1 node pace/offline.cjs mercycheck
```

瞄住大宫门装填的守兵，先开口、松开瞄准、暂停、转开和开枪。确认玩家没下令前不掉枪，命令只能给当时的人和当前这发装填。等守兵往木障后跑再瞄他，核对视线、指示和缴械资格一起消失。

## 接缆

```sh
node pace/offline.cjs linecheck
DT=.048 CUT=1 node pace/offline.cjs linecheck
DT=.052 NO_GROOM=1 node pace/offline.cjs linecheck
TOUCH=1 PORTRAIT=1 DT=.064 RETURN=1 node pace/offline.cjs linecheck
```

从大宫门徒步和骑马经过夹道，过前湖西岸的远枪。查抛绳中暂停、鸣枪、拉绳后退、手动转向、拿船票后走回南口。分别核对交章时、出发后和重新读档后的枪药与随行簿。

## 回你两声

```sh
node pace/offline.cjs willowcheck
DT=.048 RIFLE=1 node pace/offline.cjs willowcheck
TOUCH=1 PORTRAIT=1 DT=.064 WALK_BY=1 node pace/offline.cjs willowcheck
```

从宫门经东石桥，骑行去东路拔销，回桥北，绕进夹道。过茶盏和西岸远枪，听一声后暂停，等两声后续玩。另测装好长枪再打断第一声、重新吹哨，以及直接去柳下遇见墨子。核对重逢前后存档、随行簿、船票去向、换姿和手上弹药。

## 不惊钟

```sh
node pace/offline.cjs northcheck
TOUCH=1 PORTRAIT=1 DT=.064 node pace/offline.cjs northcheck
ALARM=1 node pace/offline.cjs northcheck
ATLAS=desk node pace/offline.cjs northcheck
ATLAS=south DT=.052 node pace/offline.cjs northcheck
ATLAS=west TOUCH=1 PORTRAIT=1 DT=.064 MOUNT=0 node pace/offline.cjs northcheck
```

从大宫门实际走到桥头，先选再撤回。沿北岸通过东夹道，存读后蹲行到御案，摸到湿帖过章。核对枪膛、备弹、体力、未响的钟和未断的旗。另开一局，在转角开枪查两名守兵的听觉记忆。自己选舆图上的位置，南门和殿西在同一时刻复查岗哨，不能随菜单镜头改位。已到御案边的进度单独验证。

## 门口我盯着

```sh
node pace/covercall.cjs
node pace/offline.cjs callcheck
TOUCH=1 PORTRAIT=1 DT=.064 node pace/offline.cjs callcheck
```

三十二个来向、两种左右站位、五种时间步长，复核两个人的转头、答话、警戒和看不见玩家时的站位。大宫门用普通输入跑三遍。站着听完第一声，暂停再继续，量回击前的警示。喊话和应声时各放一次烟，确认应声前能打断，接手后能守住，绕侧的人没有和他交换位置。

## 擦耳

```sh
node pace/aftershot.cjs
node pace/stealth.cjs
EXPOSED=1 node pace/offline.cjs courtcheck
```

三十二个方向，各自转身核左右。测木障倒下后能否碰到下一道墙，换段时清掉余响。再分别核对立柱、柱外、石座和短程修正。门前六次停步同时看枪响、生命、擦身弧、声音字幕和真正的落点，核对近弹与受伤分开记录。

## 末了那声

```sh
node pace/soundtravel.cjs
node pace/offline.cjs watercheck
TOUCH=1 PORTRAIT=1 DT=.064 node pace/offline.cjs watercheck
```

在六处码头轻按、蓄力、抬手或压低手腕，按落点至船的距离核对敲击间隔。另验碰船、换渡、离岸、中止、停顿和左右声像。南岸实走，先用举枪与重投打断，再记三跳四响、五跳六响。跨一次读档听船头接上，自己敲三下后上岸再来，应优先听到这三下。全程保留原战役。

## 一片青花

```sh
node pace/skipcurve.cjs
DT=.04 node pace/offline.cjs skipcheck
TOUCH=1 PORTRAIT=1 DT=.064 node pace/offline.cjs skipcheck
```

从出手到下沉，按每段落水时刻复核速度、位置和次数。检查六处泊位的避船线路与木障截断。键鼠和触屏实走南岸、蓬岛，来回暂停、登船、续档，检查战役记录和弹药。

## 手上有准

```sh
DT=.04 node pace/offline.cjs keyboardcheck
DT=.064 node pace/offline.cjs keyboardcheck
```

让方向键对准演武场十五个实际靶心，用字母 O 打靶，再到宫门前院换目标补射。逐个检查短按、长按、暂停、松开举枪键、再次举枪、点按切换以及键盘和鼠标同时按下。切出瞄准时尚未抬起的方向键不能把人带出掩体。

## 先装一把

```sh
DT=.04 node pace/offline.cjs paircheck
TOUCH=1 PORTRAIT=1 DT=.064 node pace/offline.cjs paircheck
node pace/offline.cjs rideshotcheck
TOUCH=1 PORTRAIT=1 node pace/offline.cjs rideshotcheck
```

两种操作各 13 组，核对只剩一发、先后手、短按、松开瞄准、收手、保留进度、快装好时扣扳机和暂停。再从守兵处取枪，骑马过桥，打断闸销。装第二把时先用短铳还击，核对五次枪响、剩余备弹和线膛枪停下的那一步。

## 架着走

```sh
DT=.04 node pace/offline.cjs ninthcheck
TOUCH=1 PORTRAIT=1 DT=.064 node pace/offline.cjs ninthcheck
```

从三处走到伤兵跟前。核对守兵、木障和地上两人的身份，逐帧跟踪两人的落脚、两肩距离、石板上的湿痕和停步。挡路再退开，暂停再继续。陪他们走几步或早早离开，到河边问人，检查没有多花药子和伤布。

## 还有一把

```sh
DT=.04 node pace/offline.cjs followcheck
TOUCH=1 PORTRAIT=1 DT=.064 node pace/offline.cjs followcheck
TOUCH=1 PORTRAIT=1 node pace/offline.cjs sightcheck
```

从序章和散骑西桥逐次按下扳机。检验两种起手、持续按着、重复点按、短暂停顿和主动装填。拔枪后试试放下瞄准、转开再回来、小幅调整、闪避、暂停。每次核对开火次数的变化、膛内药子和备弹，保留散骑先前记录。对照三档交战强度、改回原枪和点按瞄准。竖屏还要用鼠标微调一次，核对触控电脑两种输入的落点。

## 杨九

```sh
node pace/offline.cjs ninthcheck
TOUCH=1 PORTRAIT=1 DT=.064 node pace/offline.cjs ninthcheck
node pace/offline.cjs savecheck
```

从序章进入前院，等守兵放行。分别测试直接问路、先喊人再迎上侍卫、折返、贴身藏匿、先瞄准再收枪和前往河边。对照侍卫从侧面与头顶方向接手时的行进角度、掌心间距、弹药和布条。读纸背，退出再继续。提前上马应保留宫门见闻，不能凭空知道马夫的消息。未见过杨九的旧档仍可读。

## 让一步

```sh
node pace/column.cjs
TOUCH=1 PORTRAIT=1 node pace/offline.cjs reliefcheck
node pace/offline.cjs lanescheck
TOUCH=1 PORTRAIT=1 node pace/offline.cjs lanescheck
node pace/offline.cjs paintcheck
node pace/offline.cjs comradecheck
TOUCH=1 PORTRAIT=1 node pace/offline.cjs comradecheck
node pace/offline.cjs firelanecheck
TOUCH=1 PORTRAIT=1 node pace/offline.cjs firelanecheck
node pace/offline.cjs courtcheck
EXPOSED=1 node pace/offline.cjs courtcheck
node pace/offline.cjs gatecheck
TOUCH=1 PORTRAIT=1 DT=.064 node pace/offline.cjs gatecheck
```

模拟单人绕障、会车、相交、跟队、双排过门、排头装填与坡道往返。逐步核对脚下距离、最大转角、真实行进方位与身体方向的差值、同伴间距，以及收步后保留下来的最后一步。位置检查走实际游戏里的巡逻代码。窄屏下移开镜头，队伍仍应等领队挥完手，错开撤离。战役入口另测停下读手势、继续冲、等候过期和举枪打断。标记敌兵手中的画卷，走到他松手后画卷落地的地方。检查过门、停步距离和收画，尤其是西坡亭下。再分别瞄准宫门左右两名守兵，向每个人的两侧各打偏九十一厘米。偏向木障时应打在木头上，穿过空当才应看见他低头，另验正中和远离。门前屏息时原地留枪，让守兵走出准星。用鼠标或滑屏重新跟到他胸前，确认视点没有凭空升高，扳机的一发落在他身上。再分别提前停步和走进缺口，向同一人开火。核对两处位置放烟与不放烟的四种援手结果，以及近手、抛布、给布、反悔和拾回。门前四十二次交火统计中弹次数和慢瞄容错，另从新的一局开始，在六处放下武器站住，记录守兵开火与真实受伤的次数。六处都须遇到至少两枪，至少四处在二十四秒内被打中两次。

## 先别动

```sh
node pace/patrol.cjs
node pace/offline.cjs gatecheck
TOUCH=1 PORTRAIT=1 DT=.064 node pace/offline.cjs gatecheck
LEVEL=0 DT=.052 node pace/offline.cjs gatecheck
LEVEL=2 DT=.064 node pace/offline.cjs gatecheck
```

大宫门，按哨兵的视野、声音和手势停步。跑步、步行、换出发时刻，核实见面、蹲下、收枪，提前走到倒地两人身边。退后再向前、站起、举枪、开火另测。低与险境用设置面板选档，先核实备弹。键鼠静音潜行还要逐帧核对声音字幕，区分拦路的断喝、哨声和救人时的轻声。无显示的脚本只检验动作、提示和命中记录，触点与画面另在浏览器复测。

## 马桩前

```sh
node pace/hitch.cjs
node pace/offline.cjs displaycheck
node pace/offline.cjs forkcheck
TOUCH=1 PORTRAIT=1 node pace/offline.cjs forkcheck
```

对照值房近景实物和遮挡。核对骑乘与步行的收步距离，绕行、斜擦和退步保持原方向。用真实输入从桥头绕到值房，按提示挪开看闸销，继续走到桩头再开枪。打掉红布后换短铳，核对木面、命中数和解开的缰绳。

## 响在手里

```sh
TRACE=1 node pace/offline.cjs quickcheck
TOUCH=1 PORTRAIT=1 TRACE=1 node pace/offline.cjs quickcheck
```

步行与骑乘各从首页进入。以同帧或错开数帧的方式拔枪、点射。检查装填末尾的轻微修正、快速转开再回来、按了两次、松开瞄准、换枪、收手、闪避、暂停与提前太久。逐次核对射击数、备弹、膛内药子和是否仍然待发。散骑部分还会对照战役存档。

## 把枪推过来

```sh
node pace/morale.cjs
node pace/offline.cjs mercycheck
TOUCH=1 PORTRAIT=1 node pace/offline.cjs mercycheck
node pace/offline.cjs snagcheck
```

同伴要在守兵能看见的地方，他才会回望。注意身旁的人是否已经装好枪。等玩家选择时，手臂能摆动，膝盖不在原地突然折下。检查举手、收手和持枪手的连续性。在实景中停下读完提示再交枪。核对枪离玩家近了多少，是否仍得走去捡。把枪放在前院矮箱与木障边上，从十三种姿势释放，逐帧检查枪托和枪口的高度、位置和拾取。

## 隔水敲舷

```sh
node pace/waterkin.cjs
node pace/ramblebook.cjs
node pace/offline.cjs kincheck
TOUCH=1 PORTRAIT=1 node pace/offline.cjs kincheck
```

四条航线在四种帧间隔下离队、跟上并循原迹返航。检查船距、让路、改变主意和复敲时长。在实际园林里从南岸行船，按九下，听回音，借伞、补灯、问柳四、还伞，最后回到南岸。先存好一份战役，再检查每次离开散骑都没有动它。

## 留一口气

```sh
node pace/musket.cjs
node pace/sound.cjs
TRACE=1 DT=.052 node pace/offline.cjs countercheck
TOUCH=1 PORTRAIT=1 DT=.052 node pace/offline.cjs countercheck
```

实地分别用第一人称和跟肩视角，从贴近衣襟和偏开两度的位置还击。核对双方瞄准的时刻、提示、枪管反光、呼吸和击中记录。另两轮等敌兵退到木障后再开枪，以及同时关掉闪光和时间放慢。模拟五档帧间隔，检查提前找人、转开镜头、放下枪和再度屏息。`firelanecheck` 还会在关闭慢放时验证双方同一帧打中，再打开推荐设置，按照来弹实际飞行时间复测。`courtcheck` 不传参数时实测推荐设置下的自动还击窗口。`BREATH=0` 在设置里关闭慢放，`BREATH=1` 主动按住屏息键。

## 一声长哨

```sh
node pace/lookout.cjs
DT=.064 node pace/offline.cjs echocheck
TOUCH=1 PORTRAIT=1 DT=.043 node pace/offline.cjs echocheck
```

48 个方向、四种帧间隔，核对枪声、最后目击的位置、看不见的第二枪和挡住弹道的木板。实地七次从东石桥出发，沿用同一行囊。留在原地重装、放烟、骑走、下马、连开两枪、举起短铳、瞄准命中。看清人影后只响一声，失去视线后不更新目标，循声探路的人要面向前进方向。核对哨声字幕与嘴边手势，最后一枪同时查准星、命中和伤害。

## 接着装

```sh
DT=.067 node pace/offline.cjs drycheck
TOUCH=1 PORTRAIT=1 DT=.043 node pace/offline.cjs drycheck
```

从散骑的东石桥走到柳树下。两把枪分别停在不同步骤，换手、收手、再装、暂停和读档。打到最后一发，键鼠给短铳，触屏给鸟枪，核对另一把也不能再装。另查战役存档保持原样，旧行囊仍能打开。

## 他举起了手

```sh
node pace/offline.cjs mercycheck
TOUCH=1 PORTRAIT=1 node pace/offline.cjs mercycheck
node tools/loader_test.cjs --game
```

等守兵第一枪打完，再瞄准他。留出读提示的时间，再缴械、等举手、靠近拾枪，核对同伴的反应和下一段行囊。重复时向空处开一枪，检查停手的人恢复戒备。另测抬手角度、远近、烟幕、高低木板、背向与已经瞄定的来枪。网页打包后，可用最后一条检查首次获取、复用缓存、分包损坏和单个文件更新。

## 歪尾鱼

```sh
node pace/teapot.cjs
node pace/offline.cjs teacheck
TOUCH=1 PORTRAIT=1 node pace/offline.cjs teacheck
node pace/offline.cjs teareservecheck
```

随意改变三处落脚点的顺序，检查人物在不同时间说的话、摆在桌上的碗、碗底的鱼和行囊能否对上。两条路线分别走直送和绕道，途中打断、离开和再来。反复打空再补弹，检查没有凭空换枪、扣掉多余物资或覆盖战役存档。

## 散骑

```sh
node pace/ramblebook.cjs
node pace/offline.cjs ramblecheck
TOUCH=1 PORTRAIT=1 node pace/offline.cjs ramblecheck
```

先留一份战役，再从首页进散骑。跑马，手动设标与取消，靠岸后从岛上恢复，在大宫门射击、先走再回去拾枪。越过区域边界再返回，检查物件、巡兵和行囊。每次退出都逐字比对战役存档。另测存储失败与两页同时游戏，以及不同帧率下停车和冲哨的区别。

## 隔着枪声

```sh
node pace/offline.cjs comradecheck
TOUCH=1 PORTRAIT=1 node pace/offline.cjs comradecheck
```

大宫门开枪后，等一人从原位出发，转身、走近、跪下握手。按骨骼变形后的手掌顶点核对指间距离。分别试抛布、落地拾回、中断、旁观、经过和烟雾遮挡。另测不同朝向、距离和遮挡下的抬手回应，以及多卷布分别落地和回收。用旧存档和受损记录核对簿子。

## 板沿三寸

```sh
node pace/offline.cjs firelanecheck
TOUCH=1 PORTRAIT=1 node pace/offline.cjs firelanecheck
```

从宫门步行至交火处，对照敌枪火光，在弹丸抵达前一帧、同帧、后一帧射击。核对生命、开火、命中、枪膛与备弹。走到木板后，检查照准板面、手动抬高、按住架枪、提早扣扳机和收回。抬枪时切换武器、暂停、移动、蹲伏或松开，不能多打一枪。另测短铳、空地和点按切换。

## 捎个平安

```sh
node pace/offline.cjs shoecheck
TOUCH=1 PORTRAIT=1 node pace/offline.cjs shoecheck
SHOE_WATER=1 node pace/offline.cjs shoecheck
SHOE_HAIL=1 node pace/offline.cjs shoecheck
```

从鞋摊、鱼篓和栈桥分别出发，检查当面递鞋、空手报信、追及取回、再托带、存档接续和抵达后的陈设。沿路设置四处临时木障，按不同帧长核对转向、碰撞和抵达。另测骑马喊住毛豆、船行与跑腿同时推进、暂停时等待。

## 错身

```sh
node pace/offline.cjs lanescheck
TOUCH=1 PORTRAIT=1 node pace/offline.cjs lanescheck
node pace/offline.cjs courtcheck
```

从战役里检查宫门前木箱的两种提示、兵线上的擦身避弹与正常开火、上下天光的正面挨打、提前格挡、临近接触格挡和侧身走开。记录刺刀蓄势和收招时的朝向、生命值、枪托反击与反击时间条。检查巡逻者看向身后的角度和实际移动方向，以及开局不同抵达时间能否看清守兵。

## 第七盏

```sh
node pace/offline.cjs skiffcheck
TOUCH=1 PORTRAIT=1 node pace/offline.cjs skiffcheck
TOUCH=1 PORTRAIT=1 FROM_SITE=123 HUSH=1 node pace/offline.cjs skiffcheck
TOUCH=1 PORTRAIT=1 FROM_SITE=203 node pace/offline.cjs skiffcheck
BANK_ROUTE=both node pace/offline.cjs skiffcheck
TOUCH=1 PORTRAIT=1 BANK_ROUTE=both node pace/offline.cjs skiffcheck
```

用第四版存档经读档界面入场。循灯、停桨、放灯、登岛、见人、折回、返航、再访，检查手记、弹药、护送同伴和原存档路标。两处额外起点检查低头避哨及搀扶上岸。手控去石堤柳渡和东汀松渡时，逐帧查看枣红的步幅、地面及再次上马。另用庭园水深图检查不同步长、原地掉头、弯道和湖上原路返回的全程船位。

## 一枪落障

```sh
node pace/offline.cjs cordcheck
TOUCH=1 PORTRAIT=1 node pace/offline.cjs cordcheck
GATE_RUNS=1 node pace/offline.cjs cordcheck
node pace/offline.cjs parcelcheck
```

四处实走到位，检查近处木障挡住绳结、射绳不穿透、木板落地后换短铳命中，以及装填途中离开失效掩体时的脚步和朝向。可选的六处开局检查记录侍卫离枪线的距离。护心镜检查只有同一局第一次中枪没掉血、第二次确实掉了 32 点才算通过。遇到整轮打偏、守兵收队，会另开一局重测。

## 画外有人

```sh
node pace/offline.cjs paintcheck
TOUCH=1 PORTRAIT=1 node pace/offline.cjs paintcheck
VISIT_ALL=1 node pace/offline.cjs paintcheck
node pace/offline.cjs savecheck
```

以旧版存档进入各段，模拟从出发处压低身形走到画轴或绸带旁，拾取一次后检查行囊、死亡重试所用的进度及舆图。八处画卷、三处红绸全程不击发。万方安和实际去过杏花春馆再返回，键鼠另测扶人到大水法。设 VISIT_ALL 时将八处对景路都走一遍。

落地测试使用随游戏的同版三维库，比较不同坡度、角度和步长下的接触与最终位姿。另核对隔墙、隔层、背包上限、先见景与先收画、导入次序和重复拾取。

## 临行一物

```sh
node pace/offline.cjs parcelcheck
TOUCH=1 PORTRAIT=1 node pace/offline.cjs parcelcheck
node pace/offline.cjs savecheck
node pace/offline.cjs stonecheck
node tools/loader_test.cjs
```

检验出发选择、操作中拾取与不会重复发放、单次抵弹、喂枣红、重试、演武场和旧档。开局选择只对新战役生效。按已解缰的存档进入时，物品标记应立即与背包一致。

另将园林实际送入的新法线、实例矩阵与通用实现逐条比较。在线载入测试在断网、损坏缓存、浏览器禁用存储及慢速连接时也核对内容，下载速度用实际网络单独测量。

## 稳枪

```sh
node pace/musket.cjs
node pace/offline.cjs finecheck
TOUCH=1 PORTRAIT=1 node pace/offline.cjs finecheck
AIM_CONTROLS=1 node pace/offline.cjs finecheck
THIRD=1 BRIEF_AIM=1 node pace/offline.cjs finecheck
node pace/offline.cjs loadcheck
```

每发从拾枪开始。两个正中样本外，在 17 至 28 米处把准星有意放在衣襟旁。核对长短枪、键鼠和触屏，跟踪实际扣扳机时命中的人、木障、枪口和屏幕上的准星。手动转动、关闭、暂停、松开与险境不得触发自动开枪或带动视角。打到木障按未命中记录。这组刻意偏靶的样本只检查边界，不估算普通玩家的命中率。

## 门班还在

```sh
node pace/offline.cjs answercheck
TOUCH=1 PORTRAIT=1 node pace/offline.cjs answercheck
WATCH=1 node pace/offline.cjs answercheck
MOUNTED=1 BOTH=1 node pace/offline.cjs answercheck
REVEAL=1 node pace/offline.cjs answercheck
STANDOFF=1 node pace/offline.cjs answercheck
```

从宫门缴械和东石桥解缰走到西配房，核对同一人、举手、中途松开、暂停、转身守路与存档。读回桥头后走到御桥，一人留守、一人查探，慢行不掉血。另测两地都有回音、举枪会暴露、放下枪以后中弹不会再掉一支枪。装填检查另有六种屏幕比例、双手布头共 84 个接触点。旧档经菜单读回，门班记录损坏、早于相逢或没有缴械记录时保留原件。

## 不落镫

```sh
node pace/offline.cjs snagcheck
TOUCH=1 PORTRAIT=1 node pace/offline.cjs snagcheck
node pace/offline.cjs loadcheck
```

宫门缴械后，用短铳对付第二名仍在战斗的哨兵。把两支枪留在地上，循声去东石桥解缰。用舆图寻回第一支枪，核对暂停、收绳、举枪与换枪的中断，骑马收回一枪一包，备弹从 10 到 15 再到 19，第二次仍握短铳。核对落物的标记、远行、满十二件时的保留顺序。另查左右手套绳、木障和墙面遮挡、枪身端点，六种屏幕尺寸下的前景手掌和世界绳头。

## 收队号

```sh
node pace/behindboard.cjs
node pace/offline.cjs reliefcheck
TOUCH=1 PORTRAIT=1 node pace/offline.cjs reliefcheck
```

转动地面与遮挡，检查临时借用木障的藏身点、回身点、同伴占位、开火方向和间距。另测撤离时一人抬手、同伴分路的顺序。战役内从宫门步行进场，用不同的停步位置观察守兵先放枪再借位，核对装填、视线、胸口的高度变化和停火。声音字幕的距离、方位和优先顺序由 `pace/stealth.cjs` 检查。

## 鞍上双枪

```sh
node pace/offline.cjs rideshotcheck
TOUCH=1 PORTRAIT=1 node pace/offline.cjs rideshotcheck
node pace/offline.cjs saddlecheck
TOUCH=1 PORTRAIT=1 node pace/offline.cjs saddlecheck
```

从宫门让对手放下枪，捡枪、到东石桥牵马，在鞍上换枪、暂停、续玩，再用长枪打中闸销。验证中断装填改射短铳，最后装好长枪只花一发备弹。同乘时护住同伴要能打断装填。逐一检查两种鞍位上三种枪模在十六个俯仰和转身角度的朝向。长枪和短枪都要指向瞄准点。

## 纸马过河

```sh
node pace/offline.cjs showcheck
TOUCH=1 PORTRAIT=1 node pace/offline.cjs showcheck
node pace/restpost.cjs
```

从宫门走向戏台，停步、暂停、起跳、等船、看完离场。核对初见手记和战役路标各自保存，走到桥头牵回真马，检查绒花只在一处，第二次来访保留首次选择。另开新战役不继承。木障用中央、边缘、立柱和双侧空隙检查探身条件。

## 放下枪的人

```sh
node pace/morale.cjs
node pace/offline.cjs mercycheck
TOUCH=1 PORTRAIT=1 node pace/offline.cjs mercycheck
```

检查退路、转身到位、同伴有无掩护、装填暂停上限、举手、掉落来源和旧档。再从宫门外走进前院，观察开火装填，举枪等到提示后缴械，等枪落地再捡。检查没有开枪也没有击倒，标准难度带一发已装好的线膛枪和十五发备弹到下一处，退出后继续，放行记录还在。另测收枪和直接贴近两种做法，确保没有自动缴械。

## 探身射击

```sh
node pace/restpost.cjs
node pace/offline.cjs restcheck
TOUCH=1 PORTRAIT=1 node pace/offline.cjs restcheck
```

用街障的真实碰撞计算检查 1,280 组方向、高度、距离、屋檐及细柱。288 组允许探身，在 15、30、60、120 和 144 帧下检查起身、缩回、转身和中途离开。另从新战役步行到左右两座木障，用第一人称和肩后视角分别举枪，检查视点高度、被发现时机、击中、松开回落和枪弹结余。肩后视角还要从衣领扫到腰线，准星处看得见衣襟时检查实际枪管有没有擦到横木。

按住和点按切换都要能收回。暂停、移动、换枪、急蹲都能取消尚未发出的枪。把短铳压向木头开火，必须看到提示，弹药减少，板后的守兵不掉血。以上操作由按键和触屏事件驱动。

## 木障两侧

在宫门前院让守兵看到顺子，再用走路或摇杆绕到高木障后。留在原地、放烟、走开、改投碎瓷各跑一遍。顺子躲住以后，只有之前亲眼见过他的守兵能取用这次目击。改变顺子在视线之外的走法，检查包抄者和目标点是否保持不变。用 360 组旋转、距离、两侧与难度组合检查能否找到真实射界。

```sh
node pace/cornerpost.cjs
node pace/offline.cjs cornercheck
TOUCH=1 PORTRAIT=1 node pace/offline.cjs cornercheck
```

在 2.7 的标准难度键鼠实测中，以躲到障后为起点，第 1.52 秒听见靴声，3.80 秒对方重新看见人，6.56 秒举枪，8.12 秒开火。同样的路线上放烟，对方走到角落探看，再回防。本组时间只用作复测样本，游戏中路径、动作时机随现场情况而变。

## 宫门和演武场

在离线文件里用原来的键鼠或触屏事件，检查从拿枪到缴枪的全过程。演武场以十五米靶为准，屏幕不动时跟踪举枪前后的弹道。宫门一路走到木障，先后打出两枪，去落枪处缴获，再用新枪射击并经过第二个弹包。逐帧比较士兵脚下的位移与面向，检查射击时是否停稳、是否从掩体出来再退回。移动、瞄准和开火都由输入驱动。测试能读到目标位置，不能代表真人的命中率。

```sh
node pace/offline.cjs sightcheck
node pace/offline.cjs fightcheck
TOUCH=1 PORTRAIT=1 node pace/offline.cjs fightcheck
node pace/patrol.cjs
node pace/musket.cjs
node pace/offline.cjs courtcheck
```

`courtcheck` 用 7 种瞄准时长和 6 种距离、停留时间的组合，步行穿越火线 42 次。每次停下瞄准 0.5 至 3.2 秒，就算敌人此时已经躲到掩体后也会开枪。分别检查有多少次能靠近并捡到枪，慢瞄准时有多少次体力只剩 4 点或已经倒下。完整复测会运行这组压力测试。

另在序幕后等待 0 至 32 秒，按 16 种时机从正门进前院。距院中 28 米时，视线内至少有一名仍在值守的联军士兵，且顺子未受伤。

从 2.7 起，宫门测试选人时会先剔除相机背后和视野外的目标，避免向身后的人转枪。固定输入的 42 次直行用例命中 99 发，共开 109 枪。42 次均能缴枪，18 次慢瞄均未重伤。这是自动操控结果。

**早期对照。** 以下是修改测试选人前的记录。标准难度用同一组键鼠输入，对比停步举枪和停步举枪后按 F。每组 42 次，各含 18 次慢瞄。下表列出命中数和总发数。两种操作各有 168 次成功缴枪，过院时体力中位数均为 68。没有倒下。

| 随机种子 | 普通瞄准 | 凝神 | 普通慢瞄重伤 | 凝神慢瞄重伤 |
| --- | ---: | ---: | ---: | ---: |
| 8321 | 105 / 116 | 116 / 119 | 2 | 0 |
| 79253 | 104 / 115 | 116 / 119 | 2 | 1 |
| 1931 | 104 / 116 | 116 / 119 | 1 | 1 |
| 246001 | 105 / 115 | 116 / 119 | 2 | 0 |
| 合计 | 418 / 462 | 464 / 476 | 7 / 72 | 2 / 72 |

脚本会转向可见目标，按固定时长跟踪。实际射击次数随敌人的掩护与玩家受伤情况变化。结果用于同一关卡的条件对照，不能预测真人命中率。

```sh
for seed in 8321 79253 1931 246001
do
  SEED=$seed BREATH=0 node pace/offline.cjs courtcheck
  SEED=$seed BREATH=1 node pace/offline.cjs courtcheck
done
```

`fightcheck` 另查哨兵举手、同伴回望和接到手势的顺序。枪机倒计时和紧急提醒共用实际击发时间。凝神不替玩家转动镜头，放下枪能恢复。最后一段故意边举枪边走向门墙，检查枪口受阻与退路提示，触屏不显示键盘键名。

弹药核对同时计入长短枪膛里的弹、共用备弹、已打出的子弹、纸包和沿路补给、每章补足、战场缴获。未拾取的枪、退让的敌人和重试前作废的弹药不写入存档。

## 听声和步态

```sh
node pace/inquiry.cjs
node pace/stepcheck.cjs
node pace/offline.cjs listencheck
TOUCH=1 PORTRAIT=1 node pace/offline.cjs listencheck
BOOT_TEST=1 node pace/offline.cjs fightcheck
```

宫门前朝左、直前和朝右投瓷。逐步记录谁先转身、谁走到落点、谁留守，检查探查未果后原路归岗、听枪放弃搜查和弯腰、起身时的命中。枪测按画面中胸部的投影对准，验证的是姿势与受击位置的一致性，不能当作玩家命中率。步态先分别输入直走、转弯等移动轨迹，再在实战里跟踪靴底网格接地时的横向位移。设 `DUMP_BOOTS` 为输出路径可保留样本。

## 东石桥和御河马厩

```sh
node pace/offline.cjs forkcheck
TOUCH=1 PORTRAIT=1 node pace/offline.cjs forkcheck
BRIDGE=shot INPUTS=1 RESTORE_ALL=1 node pace/offline.cjs tactical /tmp/ym-bell
```

前两项从序幕开始，实走到桥头，检查取消指引、提前解缰、上马、读档、听哨和西行。骑到马厩可拔销或射击，也可直接去撞钟。再从沿途四个位置分别改走桥头，核对已得物品和血量。

第三项单独把提前解缰的战役走到片尾。`BRIDGE` 可选 `shot` 打闸销、`hand` 亲手拔销或 `west` 径直西行。到西行这一步才开始计时，之前用相同键鼠实际行走、存档和继续。直奔东石桥少走四处和一道前哨，连尾声应有 240 个不同的存档位置。检查整场重读、马夫的手记与片尾哨声。这三种走法不计入下方九次常规战役。

本次从桥头出发的三条路线均走完二十四章，未倒下，也没有返回路标。射击救马的战术走法共 16 发 16 中，含给闸销的一发，重新打开 266 份进度。护驾走法亲手拔销，重新打开 277 份进度。潜行走法不回哨，重新打开 265 份进度。后两趟全程未开枪。

## 舆图选点和顺子手记

先用游戏里的行走判定核对舆图到各处的路线，再用控制器从宫门出发，走到标记后折返。注意水岸折线、回头时的原有目标、换马、手记次序和存档位置。骑乘包扎另测松手、开火与布条消耗。

```sh
node pace/offline.cjs mapcheck
MARK=2469,308 NOTE=O0 INTERRUPT=1 node pace/offline.cjs roamcheck
MARK=1754,1541 NOTE=P0 node pace/offline.cjs roamcheck
TOUCH=1 PORTRAIT=1 MARK=1172,1438 NOTE=R0 INTERRUPT=1 node pace/offline.cjs roamcheck
SADDLE=1 LONGRIDE=1 node pace/offline.cjs roamcheck
node pace/offline.cjs saddlecheck
TOUCH=1 PORTRAIT=1 node pace/offline.cjs saddlecheck
```

## 御河西桥

从开场捡枪出发，走到两岸或停在桥心。核对双方捎话、敲片、打响、半途改主意、师徒会面与接表，检查另起和续档不会把当前弹药、伤势写回路标。键鼠组另用同一段过桥动作、地形和铜片架，检查骑马与步行占位、三档帧长共 7,434 组，单独统计能否绕行与过桥用时。

```sh
node pace/offline.cjs westcheck
TOUCH=1 PORTRAIT=1 WEST_CASES=0word,1shot,1hand,0shot,0bridge node pace/offline.cjs westcheck
```

## 复核本次记录

只查已存结果，可以运行第一行。要从头玩完所有测试，运行第二行。两者都先核对离线游戏与源码，再做台本、存档、引路、绕行、唤马和越障检查。

```sh
node pace/acceptance.cjs
node pace/acceptance.cjs --replay
```

从头复测还会逐章查第一分钟、辨路、路上遇人和问答，检查演武场、装填、宫门受伤、同伴站位、旧档、读写异常与游园。随后用三种策略、不同输入和步长完成九次全程与四种马匹试验。记录与日志写入临时目录，开始时打印路径。两种方式都检查记录的构建摘要和输入方式，逐章比对随行簿与该轮实际记录，再查片尾、手记和游园。不会覆盖已有记录，也不读取玩家所在浏览器的进度。

单查某一项时，可用下面的命令。

```sh
python3 tools/check_offline.py pace/redesign/*.json
node pace/report.cjs pace/redesign/tactical.json pace/redesign/stealth.json pace/redesign/escort.json
node pace/report.cjs pace/redesign/portrait.json pace/redesign/rehearsal.json pace/redesign/rate.json
node pace/report.cjs pace/redesign/input-tactical.json pace/redesign/input-stealth.json pace/redesign/input-escort.json
node pace/report.cjs pace/steed.json
```

第一条核对体积、署名、剧本、内嵌资源与记录的 SHA-256。换过包时可省略记录参数单查包。最后一条读改造前的随行版。

| 标准难度 · 40 毫秒一步 | 操作加过场 | 遇到 / 同场峰值 | 开枪 / 击倒 | 划船 | 重逢可操作 | 静默 |
| --- | --- | --- | --- | --- | --- | --- |
| 战术 tactical | 1:39:42 | 195 / 6 | 20 / 20 | 147.08 秒 | 29.52 秒 | 31.36 秒 |
| 潜行 stealth | 1:40:08 | 194 / 6 | 0 / 0 | 149.68 秒 | 29.52 秒 | 31.36 秒 |
| 护驾 escort | 1:34:24 | 194 / 6 | 0 / 0 | 149.68 秒 | 24.96 秒 | 31.36 秒 |

三次均到达 won，24 章、211 个任务点、33 处前哨、66 次返回首页后继续。零死亡重试、零回路标。战术与潜行主要步行寻驾，护驾输入尽早骑马。三次在第十五章重逢时的持续输入均为 16.8 秒。章节菜单立刻确认。以上来自相同步长的标准三线。模拟时间含演出，不含阅读、思考与通关后的游园。估算额外阅读时间时，以每秒 6.4 个字单列。装填可与移动同时发生。真人首玩速度与设备帧率需要另测。

## 无显示环境下从头复跑

用本机 Node.js 即可。输出参数是文件名前缀，程序会写入对应的 `.partial.json` 和 `.json`。示例写到临时目录，避免覆盖已有记录。

```sh
COMPANY=1 RESTORE_ALL=1 PROFILE=1 node pace/offline.cjs tactical /tmp/ym-tactical
COMPANY=1 RESTORE_ALL=1 PROFILE=1 node pace/offline.cjs stealth /tmp/ym-stealth
COMPANY=1 RESTORE_ALL=1 PROFILE=1 node pace/offline.cjs escort /tmp/ym-escort
HANDSET=1 TOUCH=1 PORTRAIT=1 TOGGLE=1 node pace/offline.cjs tactical /tmp/ym-portrait
INPUTS=1 node pace/offline.cjs tactical /tmp/ym-inputs
LEVEL=2 node pace/offline.cjs stealth /tmp/ym-hard
REHEARSAL=1 DT=.078 node pace/offline.cjs escort /tmp/ym-rehearsal
SEED=91617 DT=.016 node pace/offline.cjs stealth /tmp/ym-rate
node pace/report.cjs /tmp/ym-tactical.json /tmp/ym-stealth.json /tmp/ym-escort.json
```

- `offline.cjs` 从交付文件载入 Three.js、园林建筑、地表、原生天光、18,357 格导航和战役控制器。用内存存储、简化的页面元素和空绘制接口代替浏览器。省去园林环境逐帧更新、像素输出、音频设备及页面排版。只有受信任的本地构建适合运行。
- 两种执行环境共用 `pilot.js`。脚本读取控制器状态与路线，投影瞄准，发送按键和视角位移，用 `advance(dt)` 推进。不会改角色坐标、敌人生命或关卡进度。随机流在场景初始化后固定。读到目标位置和来枪预警的速度超过人手。掉帧测试更改模拟步长，不测显卡。
- 战术在有射界时选射，其余时间潜行和引开哨兵。潜行不扣扳机，还试跪叩、装死与屏息。护驾练习照料枣红、喂水、搀扶、跳沟滑落重上马、东湖门岸歇脚和应答。开场让鸟枪落地，再俯身捡起，核对药子和枪声。另测抢掠者停手、铜钟和箱扣处的落点。十一处路遇分别练收枪、停留与经过，记录对方的反应及听到的话。三种策略在前哨前后都通过暂停、退出、继续检查装备和进度。另保留 field、fixed、manual、mixed、ride、sprint、assist、resume、passage 等对照输入。
- `RESTORE_ALL=1` 通关后逐份导入本轮在内存里实际写下的存档，从设置面板预览、确认并继续，检查场景、随身状态和进入后的第一帧。章末与下一章简报两次保存的补给必须相符。结局存档应接到尾声。这组检查不计入通关耗时和性能采样。
- `PROFILE=1` 记录逻辑更新耗时的中位数和分位数，单位毫秒。`TOUCH=1` 使 24 章独有动作走触屏指针事件，包括船桨、双指、拖牌、无字段。护驾中还会按住实际的照料提示。其余行走仍用控制器。`REHEARSAL=1` 在关键处停手或故意做错，再尝试完成。同一回合后还会核验实际写出的进度、手记、史实片尾、无战斗游园与照片效果。
- `INPUTS=1` 给页面装上内存事件监听器，读单文件里的键盘转交脚本，走游戏的窗口键鼠回调。每次推进后执行 `story.after()`，定期核对视角与投影矩阵。按章检查最后一帧的捕获与释放调用，另加 `REDUCE=1` 模拟系统减弱动态时直接保留实景。使用 `LEVEL=0`、`LEVEL=1`、`LEVEL=2` 可在新战役开始前通过设置按钮选择低、标准、险境。战术、潜行、护驾都可以这样复测。
- 可选的 `LENS_DIR=/tmp/ym-lens LENS_MATCH='^(10|15|20|21|23|24|coda)-' LENS_DELAY=.9` 放在命令前，按镜头位置载入近处地形，用软件投影检查几何遮挡和取景。输出忽略网页布局、贴图、着色器和灯光。用 `LENS_MATCH='^care-'` 取景可查看抚颈、喂豆、蒙眼和拔刺的手势。再加 `REHEARSAL=1`，还会中断并重试，另在东石桥捧水饮马。默认使用基础马模型，另加 `HORSE_SKIN=1` 模拟贴图就绪，改用详细骨骼模型，仍只呈现几何。用浏览器检查画面时，后台需手动调用 `window.expansion.render(true)` 后截图。

## 低配与每步耗时

用同一台机器依次执行以下几行，前两次计时不要并行，也不要同时取景。模拟里不生成屏幕像素。控制器、园林模型、载入包和自动输入都会占用进程内存。记录的是 `advance` 函数的执行时间，不含实际显示、页面排版或声音设备。

```sh
d=$(mktemp -d)
PROFILE=1 node pace/offline.cjs tactical "$d/auto"
LOW=1 PROFILE=1 node pace/offline.cjs tactical "$d/low"
node pace/report.cjs "$d/auto.json" "$d/low.json"
node pace/quality.cjs "$d/auto.json" "$d/low.json"
node pace/offline.cjs displaycheck
LOW=1 node pace/offline.cjs displaycheck
```

`profile` 按场景和整程列中位数、P95、P99、最大值和超过 1/60 秒的次数。另存最慢八步的章号与任务编号，进程内存每 600 次更新及遇到慢帧时采样。可加 `TIMING_GC=1`，把 Node 改为 `node --expose-gc`，在全部计时结束后另测回收后的内存。时钟包括通关后的游园测试。质量对照忽略统计开销、系统时间与换章飘烟，逐项比较其余结果。独立的 `displaycheck` 核对序幕和重逢回放的纹理、几何复用、阴影及景深绘制次数。镜头、灯具分开。

## 点按、减弱晃动与触屏

单用 `TOUCH=1` 检查手部动作。加 `HANDSET=1` 时，路上也改经触屏的摇杆、转向区、按钮和菜单，记录按下与松开次数、滑动、同时用指峰值和未找到的按钮。默认横屏，可加 `PORTRAIT=1`。整线用 `TOGGLE=1` 测点按保持，再按放开。键鼠端用 `TOGGLE=1 INPUTS=1`。加 `QUIET_VIEW=1` 从设置菜单关掉晃动、枪火闪光与耳鸣，切到特大字幕。用同一输入和种子复核伤势、枪数与手记。

运行 `node pace/offline.cjs comfortcheck` 验证暂停、取消指针、重新按住、拾枪、蹲下、闪避、两种视角、三档字号、稳镜与枪火灯。用 `node pace/sound.cjs` 另查耳鸣及声音采样。脚本只检查事件处理和状态，不验证真机触点命中、排版、显示亮度或听感。

## 装填、屏息与白烟

每章选一处路标，经面板读入步行和骑乘进度，转身朝枣红原先站的位置举枪、在鞍上向下瞄，检查瞄线与同伴模型是否相交。用 `node pace/offline.cjs companycheck`，可加 `STAND=1` 站立，`THIRD=1` 切到身后，`HORSE_SKIN=1` 选贴图加载后的模型，`LENS_DIR` 留下取景。整线以 `COMPANY=1` 随实际输入记录同伴、准星、主动马嘶和守兵听到的声音。同一段必须先按下马嘶，只有松手、按别的键或在前一段按过都不算。也可和窗口键鼠、触屏合用。下例每秒推进 60 或 30 次逻辑，不测设备的显示帧率。

```sh
COMPANY=1 INPUTS=1 REDUCE=1 SEED=91617 DT=.016666666666666666 node pace/offline.cjs tactical /tmp/ym-key60
COMPANY=1 PORTRAIT=1 TOUCH=1 HANDSET=1 TOGGLE=1 SOUND_TEXT=1 QUIET_VIEW=1 LOW=1 SEED=91617 DT=.03333333333333333 node pace/offline.cjs stealth /tmp/ym-phone30
node pace/report.cjs /tmp/ym-key60.json /tmp/ym-phone30.json
```

`LENS_DIR=$(mktemp -d) node pace/offline.cjs loadcheck` 另取 64 帧，核对普通长枪、线膛枪、短铳和双骑装填，查看纸包、铅丸、通条以及火帽或药匙。将环境变量设为指定目录可查看图片与 `loading.json`。前半从同包源码单独建立第二副手和枪模，检查物件可见像素和手指到物件简化外形的距离。后半在真正的演武场按键，测两次 250 帧视角偏差、换枪转头后白烟余时、各步中断和停步装填。声音另由 `node pace/sound.cjs` 检查生成的采样和各处回声。实机仍需看光照、材质与混音。

## 三档对照

分别在本机临时目录运行。每条记录先独立检查行程、药子和操作，再核对九次是不是同一个构建、随机种子与步长。单看通关时间会漏掉伤势与补给。

```sh
d=$(mktemp -d)
for level in 0 1 2; do
  mkdir -p "$d/$level"
  for route in tactical stealth escort; do
    LEVEL=$level node pace/offline.cjs "$route" "$d/$level/$route"
    node pace/report.cjs "$d/$level/$route.json"
  done
done
node pace/balance.cjs "$d/0" "$d/1" "$d/2"
```

另可用 `EXPOSED=1 LEVEL=2 node pace/offline.cjs tactical "$d/exposed"` 刻意站在明处，不伏低、不扔瓷片、不让马嘶、不包扎、不开烟幕。仍会走到门口停步，执行必要的章节动作。该试验可能连败，达到重试上限会停下，保留经过和最后位置。不要混入九次正常通关。低档把命令中的 `LEVEL=2` 换成 `LEVEL=0`，特别核对堤上锣亭前哨到主目标的交接。缓慢恢复中的生命也应与读档后逐位相同。

## 专项检查

```sh
python3 campaign/rebuild.py --check
node campaign/verify.cjs
node pace/route.cjs
node pace/forward.cjs --all
node pace/guideflow.cjs
node pace/horsepath.cjs
node pace/guide.cjs
node pace/jump.cjs
node pace/offline.cjs inputcheck
node pace/offline.cjs loadcheck
node pace/offline.cjs companycheck
node pace/offline.cjs reincheck
node pace/offline.cjs bearingcheck
PORTRAIT=1 node pace/offline.cjs talkcheck
node pace/offline.cjs comfortcheck
node pace/offline.cjs opencheck
node pace/offline.cjs roadcheck
node pace/offline.cjs tourcheck
node pace/offline.cjs fieldcheck
node pace/offline.cjs savecheck
node pace/offline.cjs archivecheck
ARCHIVE_CASE=bad node pace/offline.cjs archivecheck
ARCHIVE_CASE=denied node pace/offline.cjs archivecheck
node pace/offline.cjs horse-foot /tmp/ym-foot
node pace/offline.cjs horse-mounted /tmp/ym-mounted
node pace/offline.cjs horse-portrait /tmp/ym-mounted-portrait
node pace/offline.cjs horse-ferry /tmp/ym-ferry
```

`route.cjs` 把 85 段镜头转场与需亲自控制的路程分开。按可玩折线约 12,297 米，反向重走约 752 米。实际人物会提前转弯、绕障和靠近交互，所以步、骑读数之和不等于路线总长。`forward.cjs` 每米采样一次，跳过不足 10.8 米的相邻路段。与早先路段相距不超过 6 米且方向点积小于 −0.6 时计为反走。

`archivecheck` 在隔离的内存里模拟写满、恢复写入和另一页先改进度。另两例从损坏记录或拒绝读取的状态启动。检查的是暂停后导出按钮生成的文件内容，不触碰浏览器内的玩家存档，也不模拟系统下载确认。

从十六至二十四章的旧路标读入，`talkcheck` 用问话下的原句按钮检验十八次应答和过期触控，另测三档字号的沉默时限、藏身、照料与暂停。暂停翻看「方才的话」时查问答次序、未选的回答和重进。宫门及特大字幕另查拾枪当时的心声，声音字幕整线另查末章隐字。

用 `SOUND_TEXT=1` 测静音下的声音字幕。战术、潜行或护驾跑完全程时记录动静与八向，检查暂停、演出、换章与无字段落应收起。与 `LENS_DIR` 一起用时也按响动各留一张现场图。交付复测在键鼠潜行路线启用，必须实际显示马嘶。护驾路线上马早，有时只在一处让枣红出声。若马嘶被钟声、转身靴响等盖过，则逐处查原字幕、守兵听到马鸣的人数变化和下一帧字幕。没有这三项依据就报错。

每章选一处长路，转身，部分先横移离开路中。用 `bearingcheck` 验证只按「辨路」的字句可以回到正路，`TOUCH=1` 改试按钮，`LENS_DIR` 留下取景。

`inputcheck` 在演武场通过键盘和鼠标消息完成十五靶、切出与切回、重开和存档隔离。`reincheck` 从后湖东桥和万方安和导入，分别用按住和点按验证松缰、转向、暂停、主动代行和潜行接管。`fieldcheck` 测宫门拾枪时的暂停与松手、主动暴露、提前增援、交火拒绝代行、昏倒、死亡、重试和包扎。`savecheck` 通过设置界面测试旧档预览、取消、备份、读取及损坏数据拒绝，再把模拟的第 2、3、4 版存档逐份送进场景。共测 1,093 组旧位置和三份通关档。马匹四种输入测解缰、上下马、跳跃、唤回、竖屏、恢复和渡湖会合。

## 章首实走

在仓库根目录运行 `node pace/offline.cjs opencheck`。脚本以旧档解锁重玩，从每章简报的继续键开始计时，保留过路镜头。分别蹲行或马上伏低、投出瓷片并等它落下、鸣枪。过福海时第一种做法改成起桨后松手。过了动物、离出发点至少 12 米且人仍活着才算成功。三种反应要不同，只有鸣枪能耗掉一发。另从新战役重做三次，计入完整序幕与拾枪。全量复跑也包含这项。

设 `LENS_DIR=/tmp/garden-start` 会在途中按位移多次取景，以深度缓冲里仍能看到的动物像素检查遮挡，写出图片和 `first.json`。这项不检查纹理、光照或网页遮挡。调单章时可加 `STARTS=3,10,16`，此时跳过新战役，摘要只算指定章。

## 连续走了多久

`report.cjs` 每章的 `quietSec` 来自 `pilot.js` 的逐帧记录。计入步行、骑马、划船三类时间，包括其间观察和犹豫。单纯跨越路点、换任务、划同一桨程、重复提示、装填都不清零。画面里出现可处理的实地机关、路人、抢掠者、同伴求助或岸炮等机会，或已进入交火、交互、章内演出、到达段落时截断。同一机会在同一任务只记首次。分章列出最长空段的起止任务、前哨及路点，三类时间相加须与整线匹配。超过 60 秒的复跑报错。老记录没有逐帧采样时不推算。脚本反映测试路线，绕远、折返或停在原处都可能改变实际时长。

## 擦肩的人

`node pace/offline.cjs roadcheck` 从存档面板逐个进入 11 个路口，先对准路人，等到看清反应再开一枪，核对耗药、亡者录和暂停后的「擦肩的人」。设 `SADDLE=1` 复查能骑马的路段。另用 `LENS_DIR=/tmp/garden-people LENS_MATCH='^road-' node pace/offline.cjs escort` 从日常行进视角和侧面检查。整线结尾再次打开手记，核对每一处的编号及反应，与通关档逐一比对。第 5 版没有这一页的旧进度保留原物品与伤势，不补填路人。

## 游园与画面

`node pace/offline.cjs tourcheck` 通过首页选景按钮走六段三十景，验证停留、隐字和恢复、照片开关、切景、回目录及退出。用 `LENS_DIR=$(mktemp -d)` 前缀可取两组几何图，每组 30 张。游园启用前先在内存中设置已通关标志，全程不接触浏览器存档。

## 有 Electron 时复测

已安装 Electron 的环境可用以下命令。测试使用临时用户目录，打开本地文件。没有 Electron 时仍可运行上面的独立检查。

```sh
cd pace
electron probe.cjs ../public/game.html tactical browser-tactical
electron probe.cjs ../public/game.html stealth browser-stealth
electron probe.cjs ../public/game.html escort browser-escort
node report.cjs browser-tactical.json browser-stealth.json browser-escort.json
electron horse.cjs ../public/game.html foot
electron horse.cjs ../public/game.html mounted
electron horse.cjs ../public/game.html portrait
electron horse.cjs ../public/game.html ferry
```

以下均为历史版本，只用于对照。命令在 `pace/` 目录中运行。旧操作与路线数字不适用于当前游戏。

## 旧版分章玩法实测

与本地游戏包 `aa99dfc19b8cf73f` 对应的两次战术输入分别保存为 `stride.json` 和 `passage.json`。两次都保留 24 章、211 个基本目标、33 个前哨，66 次退出续玩都核对了下一目标与沿途奖励。普通路线含过场 1 小时 14 分 58 秒。主动压舵、护碗、看旗伏低、弃牌、跳过引线等走法含过场 1 小时 14 分 38 秒，记录到 8 处后续战术变化。两次无重试、无返回路标。

```sh
electron probe.cjs ../public/game.html tactical fresh_stride
electron probe.cjs ../public/game.html passage fresh_passage
electron probe.cjs ../public/game.html manual fresh_freeaim
node report.cjs stride.json passage.json freeaim.json
node compare.cjs
```

对照前版 `tactical.json` 与新版 `stride.json`，第 4 至 15 章移动总计从 2944 秒降到 1664 秒，湖西夹道从 154 秒降到 63 秒。统计含潜行、穿插、压马等动作。全程累计移动超过 60 秒的阶段从 21 个降到 1 个。全程使用 E 的地点从 155 处降到 22 处，其中 8 处需要长按。前版以进入交互阶段为准，新版以发出 E 的阶段为准。射击机关、敲钟方式和玩家选择都会改变数字。两次战术输入的命中率均超过 99%，不代表真人通关时间。

另用 `manual` 验证未按 F 的走法，结果存入 `freeaim.json`。33 处前哨均靠近后手动处理，含过场用时 1 小时 21 分 22 秒。这一轮未退出读档，未重试或回路标。早期输入按马身中心投向敌人，在绮春园宫门瞄到了红柱。改成按实际镜头投影瞄准后能通关，但荷院前庭曾重试四次。加入遮挡时短距离侧移，再次从头运行得到这里的结果，游戏包没有变动。

## 上版突围战役实测

`tactical.json` 对应游戏包 `7c885c43baacd20b`。运行 `node report.cjs tactical.json` 可复核 24 章、244 个阶段和 66 次前哨存档恢复。一次模拟走完含过场 2 小时 5 分 34 秒，累计击退 538 人，重试 0 次，返回路标 0 次。脚本跳过简报阅读，按现场状态即时做出决定。此用时不能作为玩家平均通关时长。

## 旧版基准

以下三次自动输入都使用旧版的 `public/game.html`（SHA-256 以 da020a6e 开头）。每个 JSON 文件的 hash 字段可与重建脚本输出的 SHA-256 对照。

| 操作方式 | 操作用时 | 含过场 | 重试 | 返回路标 | 最低生命 |
| --- | --- | --- | --- | --- | --- |
| 步行寻驾，同骑突围（standard） | 2 小时 46 分 21 秒 | 2 小时 48 分 12 秒 | 0 | 0 | 49 |
| 步行寻驾，前哨前后退出后继续（resume） | 2 小时 46 分 3 秒 | 2 小时 47 分 54 秒 | 0 | 0 | 64 |
| 步行寻驾，长短枪交替，同骑突围（mixed） | 2 小时 54 分 39 秒 | 2 小时 56 分 30 秒 | 2 | 0 | 1 |

接驾（第 15 章末）在 standard 记录的 1 小时 40 分 27 秒。精简前的四小时战役版同样三种输入约为 3 小时 56 分至 4 小时 3 分，无一次重试，最低生命 73，接驾在 2 小时 55 分。mixed 的两次重试在第 16 章（首段护驾）和第 24 章（终站外院）。自动输入命中率约 99%，真人首玩会更慢、受伤更多。

时长按引擎时间累加后四舍五入，简报阅读不计入。以下命令从现有记录复核各章进度与时长。

```sh
node report.cjs standard.json resume.json mixed.json
node guide.cjs
node jump.cjs
```

导出的记录是测试输入结果，不包含玩家存档。重建版本后若需要更新结果，请使用不同的输出前缀重新运行。
