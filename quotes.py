"""Panda chef random quotes stored in SQLite and manageable from kitchen admin."""

from fastapi import HTTPException

DEFAULT_QUOTES = [
    "警告：本店厨师是国家一级保护动物，难吃也不准退菜",
    "竹笋卖完了，今晚被迫给大家做点人类吃的菜",
    "本店荣获我家客厅米其林零星推荐",
    "别问菜谱谁写的，问就是昨晚滚键盘滚出来的",
    "点多了吃不完打包，点少了吃不饱怪你手慢",
    "厨师声明：咸了是想让你多喝水，淡了是为你养生",
    "本店所有菜品均采用大概、好像、差不多精准调味法",
    "今晚火候全看燃气灶心情，糊了就叫烟熏风味",
    "辣度仅供参考，微辣是厨师觉得不辣，不是你觉得",
    "别看配图很精致，实物长什么样开盲盒才知道",
    "温馨提示：给厨师夸两句，出菜速度直接翻倍",
    "厨房现已接入玄学控温系统，好吃纯属天意",
    "如果某道菜格外好吃，那一定是今天锅气附体，下次不一定",
    "有忌口记得写下来，大厨备菜前会看",
    "盐放少放多全靠手抖幅度，每一口都是限量版",
    "本店不接受差评，差评一律视为客人味蕾尚未发育完全",
    "食材都是今天菜市场精挑细选的，挑剩下的我也没买",
    "出菜顺序按厨师顺手程度排列，甜品第一个上也别惊讶",
    "菜谱上写着适量，翻译一下就是凭感觉往里倒",
    "如果吃到生姜请不要生气，那是厨师为你准备的惊喜盲盒",
    "本店主打一个真诚，做砸了我会诚恳建议大家点外卖",
    "切菜大小不一不是刀工不行，是为了丰富咀嚼层次感",
    "嘴上说随便吃点，等会儿盛第三碗饭的也是你",
    "欢迎光临熊猫大酒楼，本店免单，但洗碗名额有限，先到先得",
    "偷偷点个你最爱吃的，反正别人看不到是谁点的",
    "建议大家多点点素菜，不然买菜时厨师拎不动",
    "别客气，尽管点，反正最后做不做、做几份我说了算",
    "来都来了，减肥的事留给明天的自己去烦恼吧",
    "友情提示：空手来也欢迎，带杯奶茶来直接升 VIP",
    "别光顾着点肉，本酒楼也需要一点绿色来假装健康",
    "选不出来就闭眼点，反正都是朋友，不好吃你也不好意思骂我",
    "听说今天有人自带八百个胃来，厨师现在有点慌",
    "每次说不饿的人，开饭后筷子动得比谁都快",
    "提前说好，今晚谁夸菜好吃，明天谁优先收到下次邀请",
    "饭局潜规则：最后一道菜的最后一口，通常要僵持十分钟",
    "别光点自己爱吃的，也假装照顾一下同桌那位挑食的",
    "友情提醒：早到的人有资格进厨房偷吃第一口",
    "欢迎各位干饭人光临，今天不谈工作，只谈下一口吃啥",
    "谁说家里做饭没仪式感，这不还给你整了个专属点菜系统",
    "吃饱喝足记得发条朋友圈夸夸，本酒楼全靠口碑续命",
    "刚才有只鸡蛋试图越狱，已被我当场打散镇压",
    "切洋葱的时候我哭了，洋葱说它也没想到我这么感性",
    "刚刚问了冰箱今天吃什么，冰箱亮了一下灯表示随你便",
    "菜刀已经磨好了，现在只差你点个菜给它一个表现机会",
    "据不可靠消息称，多点一道汤能提升 300% 的人生幸福感",
    "电饭煲正在默默预热，它比你更期待今晚开饭",
    "别光滑屏不点啊，口水滴手机屏幕上了",
    "犹豫就会败北，果断点下那个你盯了三秒的菜",
    "世界上没有一顿饭解决不了的事，如果有，那就加一道甜品",
    "此时不点，开饭时看着别人夹菜可别偷偷眼红",
    "再划下去菜单就要被你盘包浆了，快选两个吧！",
    "温馨提醒：厨师手速有限，点太多可能要吃到明天早上",
    "选好了就点提交，你的胃已经在后台疯狂催单了",
    "不管今天累不累，至少今晚这顿饭有人替你端上桌",
    "恭喜你刷到隐藏语录，没啥奖励，但祝你今晚抢到最大一块排骨",
]


def ensure_table(c):
    c.execute(
        """CREATE TABLE IF NOT EXISTS quotes(
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            text TEXT NOT NULL,
            active INTEGER NOT NULL DEFAULT 1
        )"""
    )


def migrate(c):
    ensure_table(c)
    if c.execute("SELECT COUNT(*) FROM quotes").fetchone()[0] == 0:
        c.executemany(
            "INSERT INTO quotes(text, active) VALUES (?, 1)",
            [(q,) for q in DEFAULT_QUOTES],
        )


def retire_old_default(c):
    c.execute(
        "UPDATE quotes SET active=0 WHERE text=?",
        ("忌口可以写，但厨师能不能记住全看缘分（开玩笑的，会看）",),
    )


def list_all(c):
    ensure_table(c)
    return [
        dict(id=r["id"], text=r["text"], active=bool(r["active"]))
        for r in c.execute("SELECT id, text, active FROM quotes ORDER BY id DESC")
    ]


def list_active(c):
    ensure_table(c)
    return [
        r["text"]
        for r in c.execute("SELECT text FROM quotes WHERE active=1 ORDER BY id")
    ]


def save(c, ident: int, text: str, active: bool = True):
    ensure_table(c)
    cleaned = text.strip()
    if not cleaned:
        raise HTTPException(400, "语录内容不能为空")
    dup = c.execute(
        "SELECT 1 FROM quotes WHERE text=? AND id!=?", (cleaned, ident)
    ).fetchone()
    if dup:
        raise HTTPException(409, "已经有这条语录了")
    flag = 1 if active else 0
    if ident:
        row = c.execute("SELECT id FROM quotes WHERE id=?", (ident,)).fetchone()
        if not row:
            raise HTTPException(404, "语录不存在")
        c.execute(
            "UPDATE quotes SET text=?, active=? WHERE id=?", (cleaned, flag, ident)
        )
        return dict(id=ident, text=cleaned, active=bool(flag))
    new_id = c.execute(
        "INSERT INTO quotes(text, active) VALUES (?, ?)", (cleaned, flag)
    ).lastrowid
    return dict(id=new_id, text=cleaned, active=bool(flag))


def remove(c, ident: int):
    ensure_table(c)
    row = c.execute("SELECT id FROM quotes WHERE id=?", (ident,)).fetchone()
    if not row:
        raise HTTPException(404, "语录不存在")
    c.execute("DELETE FROM quotes WHERE id=?", (ident,))
