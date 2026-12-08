#!/usr/bin/env python3
"""生成《AI编程工具分享·讲师手册》Word文档"""

from docx import Document
from docx.shared import Pt, RGBColor, Cm, Inches, Emu
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml.ns import qn, nsdecls
from docx.oxml import parse_xml
import os

doc = Document()

# ── 全局样式 ──────────────────────────────────────────
style = doc.styles['Normal']
font = style.font
font.name = '微软雅黑'
font.size = Pt(11)
font.color.rgb = RGBColor(0x1A, 0x1A, 0x1A)
style.element.rPr.rFonts.set(qn('w:eastAsia'), '微软雅黑')
style.paragraph_format.line_spacing = 1.5
style.paragraph_format.space_after = Pt(6)

for level in range(1, 4):
    hs = doc.styles[f'Heading {level}']
    hf = hs.font
    hf.name = '微软雅黑'
    hf.bold = True
    hf.color.rgb = RGBColor(0x0B, 0x12, 0x20)
    hs.element.rPr.rFonts.set(qn('w:eastAsia'), '微软雅黑')
    if level == 1:
        hf.size = Pt(22)
        hf.color.rgb = RGBColor(0x6C, 0x5C, 0xE7)
    elif level == 2:
        hf.size = Pt(16)
        hf.color.rgb = RGBColor(0x8B, 0x7B, 0xFF)
    else:
        hf.size = Pt(13)
        hf.color.rgb = RGBColor(0x27, 0xD2, 0xBF)

# ── 辅助函数 ──────────────────────────────────────────
def add_para(text, bold=False, size=None, color=None, align=None, space_before=0, space_after=6, italic=False):
    p = doc.add_paragraph()
    run = p.add_run(text)
    run.bold = bold
    if size: run.font.size = Pt(size)
    if color: run.font.color.rgb = color
    if italic: run.font.italic = True
    if align: p.alignment = align
    p.paragraph_format.space_before = Pt(space_before)
    p.paragraph_format.space_after = Pt(space_after)
    run.font.name = '微软雅黑'
    run._element.rPr.rFonts.set(qn('w:eastAsia'), '微软雅黑')
    return p

def add_bullet(text, level=0, bold_prefix=None):
    p = doc.add_paragraph(style='List Bullet')
    if bold_prefix:
        r = p.add_run(f'{bold_prefix}')
        r.bold = True
        r.font.name = '微软雅黑'
        r._element.rPr.rFonts.set(qn('w:eastAsia'), '微软雅黑')
        r = p.add_run(text)
        r.font.name = '微软雅黑'
        r._element.rPr.rFonts.set(qn('w:eastAsia'), '微软雅黑')
    else:
        p.clear()
        r = p.add_run(text)
        r.font.name = '微软雅黑'
        r._element.rPr.rFonts.set(qn('w:eastAsia'), '微软雅黑')
    return p

def add_table(headers, rows, col_widths=None):
    """添加表格，首行带底色"""
    table = doc.add_table(rows=1 + len(rows), cols=len(headers))
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.style = 'Table Grid'
    # 表头
    for i, h in enumerate(headers):
        cell = table.rows[0].cells[i]
        cell.text = ''
        p = cell.paragraphs[0]
        r = p.add_run(h)
        r.bold = True
        r.font.size = Pt(10)
        r.font.name = '微软雅黑'
        r._element.rPr.rFonts.set(qn('w:eastAsia'), '微软雅黑')
        r.font.color.rgb = RGBColor(0xFF, 0xFF, 0xFF)
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        shading = parse_xml(f'<w:shd {nsdecls("w")} w:fill="6C5CE7"/>')
        cell._tc.get_or_add_tcPr().append(shading)
    # 数据行
    for ri, row in enumerate(rows):
        for ci, val in enumerate(row):
            cell = table.rows[ri + 1].cells[ci]
            cell.text = ''
            p = cell.paragraphs[0]
            r = p.add_run(str(val))
            r.font.size = Pt(10)
            r.font.name = '微软雅黑'
            r._element.rPr.rFonts.set(qn('w:eastAsia'), '微软雅黑')
            if ri % 2 == 1:
                shading = parse_xml(f'<w:shd {nsdecls("w")} w:fill="F0F0FF"/>')
                cell._tc.get_or_add_tcPr().append(shading)
    return table

def add_highlight_box(title, text):
    """添加一个带标题的引用块"""
    add_para('─' * 60, size=9, color=RGBColor(0xCC, 0xCC, 0xCC))
    if title:
        add_para(f'💡 {title}', bold=True, size=12, color=RGBColor(0x6C, 0x5C, 0xE7))
    add_para(text, size=11, color=RGBColor(0x33, 0x33, 0x33), italic=True)
    add_para('─' * 60, size=9, color=RGBColor(0xCC, 0xCC, 0xCC))

def add_step(num, title, desc, detail=None):
    """添加步骤"""
    p = doc.add_paragraph()
    r = p.add_run(f'步骤 {num}：{title}')
    r.bold = True
    r.font.size = Pt(12)
    r.font.name = '微软雅黑'
    r._element.rPr.rFonts.set(qn('w:eastAsia'), '微软雅黑')
    r.font.color.rgb = RGBColor(0x8B, 0x7B, 0xFF)
    add_para(desc, size=11)
    if detail:
        add_para(detail, size=10, color=RGBColor(0x66, 0x66, 0x66), italic=True)

# ══════════════════════════════════════════════════════════
# 封面
# ══════════════════════════════════════════════════════════
add_para('AI 编程工具分享', size=28, bold=True,
         color=RGBColor(0x6C, 0x5C, 0xE7), align=WD_ALIGN_PARAGRAPH.CENTER, space_before=120)
add_para('讲师手册 · 完整版', size=18, bold=True,
         color=RGBColor(0x27, 0xD2, 0xBF), align=WD_ALIGN_PARAGRAPH.CENTER, space_after=30)
add_para('—— 写给刚接触 AI 的我们，不堆概念，现场实操', size=12,
         color=RGBColor(0x99, 0x99, 0x99), align=WD_ALIGN_PARAGRAPH.CENTER, space_after=60)
add_para('版本：V1.0 ｜ 2026年9月', size=11,
         color=RGBColor(0xAA, 0xAA, 0xAA), align=WD_ALIGN_PARAGRAPH.CENTER)
add_para('适用对象：准备主讲 AI 编程工具分享的同事', size=11,
         color=RGBColor(0xAA, 0xAA, 0xAA), align=WD_ALIGN_PARAGRAPH.CENTER)
add_para('配合演示：AI编程工具分享.html（18页幻灯片）', size=11,
         color=RGBColor(0xAA, 0xAA, 0xAA), align=WD_ALIGN_PARAGRAPH.CENTER, space_after=40)

doc.add_page_break()

# ══════════════════════════════════════════════════════════
# 目录
# ══════════════════════════════════════════════════════════
doc.add_heading('目录', level=1)
toc_items = [
    '第0章 手册使用指引',
    '第1章 三个底层概念（大脑+手脚 / Agent循环 / 提示词框架）',
    '第2章 三位主角名片 + 选用决策指南',
    '第3章 VS Code Agent 详解 + 案例A（10步手把手）',
    '第4章 dsh 详解 + 案例B（10步手把手）',
    '第5章 同一项目·两工具对比 + 接力时间线 + 常见误区',
    '第6章 Hermes Agent 详解',
    '第7章 Claude Code 与 Codex 一览',
    '第8章 现场演示流程与时间点（45分钟议程表）',
    '第9章 逐页讲稿（18页全）',
    '第10章 FAQ（老板·IT·一线三视角）',
    '第11章 术语词典',
]
for item in toc_items:
    add_para(item, size=11, space_after=4)

doc.add_page_break()

# ══════════════════════════════════════════════════════════
# 第0章 手册使用指引
# ══════════════════════════════════════════════════════════
doc.add_heading('第0章 手册使用指引', level=1)
add_para('本手册的目标读者')
add_bullet('主讲人：你需要在分享前通读，重点看第3-5章（实操案例）和第8章（演示流程）')
add_bullet('旁听的技术同事：第1-2章帮快速建立概念框架，第7章帮扩展视野')
add_bullet('管理层：第5章（对比表）和第10章（FAQ中的老板视角）可以直接看')
add_para('')
add_para('如何配合幻灯片使用', bold=True, size=12)
add_para('手册的章节编号与幻灯片页数并非一一对应，而是按「概念 → 工具 → 案例 → 演示」的逻辑组织。建议：')
add_bullet('通读第1-2章打好基础，再翻幻灯片第1-8页看对应展示')
add_bullet('第3-4章的两个10步案例，是幻灯片第8页「实战案例时间线」的详细展开')
add_bullet('第9章逐页讲稿 = 每页幻灯片 <div class="notes"> 的完整版，现场可直接照着念')
add_bullet('第8章给出了45分钟演示时间表，建议分享前按此演练一遍')
add_para('')
add_para('符号说明', bold=True, size=12)
add_table(
    ['符号', '含义'],
    [['💡', '关键提示 / 讲师心得'], ['⚠️', '常见坑 / 易错点'], ['🔍', '深入理解 / 扩展阅读'],
     ['📝', '需要学员动手的环节'], ['🎯', '核心结论 / 金句'], ['🤔', '讲师自问 / 控场点']]
)

doc.add_page_break()

# ══════════════════════════════════════════════════════════
# 第1章 三个底层概念
# ══════════════════════════════════════════════════════════
doc.add_heading('第1章 三个底层概念', level=1)
add_para('本章帮你在 10 分钟内建立理解 AI 编程工具的完整框架。理解这三个概念，后续所有工具都一通百通。')

doc.add_heading('1.1 核心公式：Agent = 大脑 + 手脚', level=2)
add_para('这是 DeepSeek 官方对 Agent 的定义，也是理解一切 AI 编程工具的起点。')
add_para('')
add_para('🧠 大脑 = 大模型（LLM）', bold=True, size=12)
add_bullet('负责「想」：理解你的需求、生成代码、做决策、判断是否完成')
add_bullet('代表产品：GPT-4o、DeepSeek V3/R1、Claude Sonnet/Opus、Gemini 等')
add_bullet('特点：几家大厂的核心竞争力，差距在推理能力和价格')
add_para('')
add_para('🦾 手脚 = Harness（外壳）', bold=True, size=12)
add_bullet('负责「干」：读写文件、跑终端命令、调用 API、试错重来')
add_bullet('代表产品：VS Code 的 Copilot Agent、dsh（DeepSeek Harness）、Claude Code CLI')
add_bullet('特点：这是选工具的关键——外壳决定 AI 能不能真的替你动手干活')
add_para('')
add_para('🎯 核心结论', bold=True, size=12, color=RGBColor(0x6C, 0x5C, 0xE7))
add_para('选工具，本质是在选「手脚」。大脑就那几家，外壳决定它能不能真的替你动手干活。')

doc.add_heading('1.2 Agent 工作循环：想 → 干 → 看 → 不行再重来', level=2)
add_para('Agent 自主干活时，内部是这样一个循环：')
add_para('')
add_table(
    ['步骤', '名称', '说明'],
    [
        ['1', '📥 接任务', '你下达目标（不是步骤，是目标）'],
        ['2', '🧠 想计划', '大脑分析任务，拆解成可执行的步骤序列'],
        ['3', '✍️ 动手改', '调用工具执行：读写文件、跑命令、调 API'],
        ['4', '▶️ 跑验证', '自己检查结果是否满足要求'],
        ['5', '👀 看结果', '如果对了 → 交作业；如果错了 → 带着报错回到第 2 步'],
        ['↺', '循环', '直到完成或达到最大尝试次数'],
    ]
)
add_para('')
add_para('🎯 这就是 AI 和普通工具最大的区别：它会自己「试错循环」，直到把任务做成。', bold=True,
         color=RGBColor(0x27, 0xD2, 0xBF))

doc.add_heading('1.3 提示词四段式框架', level=2)
add_para('把提示词当成给实习生的任务单，写清楚四件事：')
add_para('')
add_table(
    ['段落', '名称', '说明', '例子'],
    [
        ['①', '🎯 目标', '你要它做什么', '把 daily.csv 生成车间日报 Excel'],
        ['②', '📋 上下文', '背景信息、数据在哪', 'daily.csv 在当前目录，含设备号/产量/停机时间'],
        ['③', '🚧 约束', '不能做什么、必须遵守什么', '产量低于 80% 的行标红，不修改原始 csv'],
        ['④', '✅ 完成标准', '怎么算做好了', '输出 report.xlsx，含合计行，能直接打开'],
    ]
)
add_para('')
add_para('💡 四段写全，AI 才不会「自由发挥」；缺哪段，它就在哪段猜。', bold=True,
         color=RGBColor(0x6C, 0x5C, 0xE7))

doc.add_page_break()

# ══════════════════════════════════════════════════════════
# 第2章 三位主角名片
# ══════════════════════════════════════════════════════════
doc.add_heading('第2章 三位主角名片 + 选用决策指南', level=1)

doc.add_heading('2.1 VS Code + Copilot Agent', level=2)
add_para('身份：副驾驶 · 住在编辑器里')
add_table(
    ['属性', '说明'],
    [['出品方', '微软（Microsoft）'], ['模型', 'Copilot 云端大模型（GPT-4o 系列）'],
     ['界面', 'VS Code 编辑器内（Ctrl+I 调出对话）'],
     ['手脚位置', '在你的电脑上（本地文件系统 + 终端）'],
     ['记忆', '❌ 会话结束即忘，无跨会话持久记忆'],
     ['扩展', '规则文件（copilot-instructions.md）+ MCP 协议'],
     ['适合', '每天写代码的同事，需要快速改代码、加功能'],
     ['合规', '公司已购买 Azure/GitHub 账号']]
)

doc.add_heading('2.2 DeepSeek Harness（dsh）', level=2)
add_para('身份：工作室 · 浏览器工作台')
add_table(
    ['属性', '说明'],
    [['出品方', 'DeepSeek（深度求索）'], ['模型', 'DeepSeek V3/R1，部署在 Azure 上'],
     ['界面', '浏览器打开网页即用，无需安装'],
     ['手脚位置', '云端沙箱内（安全可控）'],
     ['记忆', '⭕ 任务内全程留痕（Trajectory 行车记录仪）'],
     ['扩展', '一切皆插件架构'],
     ['适合', '需要可控审计的团队任务，如数据处理、报表生成'],
     ['合规', 'Azure 部署，数据不出境，公司合规首选']]
)

doc.add_heading('2.3 Hermes Agent', level=2)
add_para('身份：远程员工 · 常驻服务器')
add_table(
    ['属性', '说明'],
    [['出品方', 'Nous Research（开源·MIT 协议）'], ['模型', 'OpenRouter 接入 200+ 模型，随便换'],
     ['界面', 'Telegram / 飞书 / 钉钉 / CLI 发消息即派活'],
     ['手脚位置', '服务器或云端 Docker / SSH / 本地终端'],
     ['记忆', '✅ 持久记忆（MEMORY.md + USER.md + 技能库），越用越懂你'],
     ['扩展', 'MCP 工具生态 + 技能自动沉淀'],
     ['适合', '7×24 全天候自动化，如定时收日报、自动提醒'],
     ['合规', '需自行部署，可自控数据']]
)

doc.add_heading('2.4 选用决策指南', level=2)
add_para('场景 → 选哪个工具：', bold=True, size=12)
add_table(
    ['场景', '首选工具', '原因'],
    [['改代码、加功能、修 Bug', 'VS Code Agent', '你就坐在编辑器前，它辅助你改，最快'],
     ['批量数据处理（CSV→Excel）', 'dsh', '交给它自己跑，有行车记录仪可追溯'],
     ['定时任务（每天收日报）', 'Hermes', '常驻服务器，到点自动干活，不用人盯'],
     ['需要审计的团队操作', 'dsh', 'Trajectory 全程留痕，谁都能回放检查'],
     ['探索性数据分析', 'VS Code + dsh', 'VS Code 改分析脚本，dsh 跑批量'],
     ['写文档 / 注释', 'VS Code Agent', '直接在代码旁写，上下文最完整'],
     ['学习新技术 / 框架', 'VS Code Agent', '对话式交互，边问边学'],
     ['生产环境自动化流水线', 'Hermes', '持久记忆 + 技能沉淀，越跑越稳']]
)

doc.add_page_break()

# ══════════════════════════════════════════════════════════
# 第3章 VS Code Agent 详解 + 案例A
# ══════════════════════════════════════════════════════════
doc.add_heading('第3章 VS Code Agent 详解 + 案例A（10步手把手）', level=1)

doc.add_heading('3.1 运行架构', level=2)
add_para('VS Code Agent 分为两层：')
add_para('')
add_para('☁️ 云端层（Copilot 大模型）—— 负责「想」', bold=True, size=12)
add_bullet('理解你的任务意图')
add_bullet('拆解执行步骤（计划）')
add_bullet('决定调什么工具（读写文件、跑命令等）')
add_bullet('判断任务是否完成')
add_para('')
add_para('💻 本地层（VS Code 编辑器）—— 负责「干」', bold=True, size=12)
add_bullet('接收你的任务')
add_bullet('收集上下文（打开的文件、项目规则文件）')
add_bullet('执行云端返回的工具调用（读写文件、跑终端命令）')
add_bullet('把结果回传云端')
add_para('')
add_para('安全关键：大脑不碰你的文件，只发「指令」；真正动手读写的是你电脑上的 VS Code。', bold=True,
         color=RGBColor(0x27, 0xD2, 0xBF))

doc.add_heading('3.2 三种干活方式（L1→L2→L3）', level=2)
add_table(
    ['级别', '名称', '怎么用', '例子'],
    [['L1', 'Tab 补全', '写代码时灰色提示蹦出来，按 Tab 收下', '写个 for 循环，它自动补完遍历逻辑'],
     ['L2', '对话 Chat', '右侧聊天框提问，它解释/重构/加注释', '把这段导出 Excel 的逻辑改成按月分组'],
     ['L3', 'Agent 自主干活', '只说目标，自己拆任务改文件跑命令', '把 daily.csv 生成日报 Excel，发邮件给班长']]
)
add_para('')
add_para('💡 今天的实战重点在 L3：怎么用一句话，让 AI 把一整件事从头到尾干完。', bold=True,
         color=RGBColor(0x6C, 0x5C, 0xE7))

doc.add_heading('3.3 案例A：按月分组改导出逻辑（10步手把手）', level=2)
add_para('对应时间线：08:50 · 早会上班长说「导出要按月分组」', bold=True, size=12,
         color=RGBColor(0x8B, 0x7B, 0xFF))
add_para('背景：车间日报系统有一个导出 Excel 功能，目前是所有数据不分组的平铺列表。班长要求改成按月份分组输出，每个月份一个 Sheet。')
add_para('')
add_para('操作步骤', bold=True, size=14)

add_step(1, '打开项目文件夹',
         '在 VS Code 中打开日报系统所在的项目目录（File → Open Folder）。',
         '屏幕上会看到项目文件树展开，找到导出相关的文件。')

add_step(2, '按 Ctrl+I 调出 Agent 对话',
         '在编辑器中按 Ctrl+I（Mac 用 Cmd+I），顶部出现对话输入框。',
         '屏幕上出现一个输入框，右下角有「Agent」模式按钮（确保选中的是 Agent 模式，不是 Ask/Edit）。')

add_step(3, '输入提示词（四段式）',
         '粘贴以下提示词：\n'
         '① 目标：把日报导出功能改成按月分组，每个月一个 Sheet\n'
         '② 上下文：导出逻辑在 export.js 里，用 xlsx 库生成 Excel\n'
         '③ 约束：保持原有列格式不变，合计行在每个 Sheet 底部\n'
         '④ 完成标准：运行 npm run test:export 通过，手动打开 Excel 确认分组正确',
         '输入后按回车，Agent 开始思考。你会看到它先列计划——通常显示「1. 读 export.js → 2. 分析当前逻辑 → 3. 改代码 → 4. 跑测试」。')

add_step(4, '查看 Agent 列出的计划',
         'Agent 会先展示它打算怎么干。确认计划合理后再让它继续。',
         '屏幕上会显示一个步骤列表，每步前面有复选框。如果计划不对，可以继续对话调整。')

add_step(5, '批准执行（Plan 模式）',
         '如果计划正确，点击「继续」或输入「继续」。Agent 开始逐个执行步骤。',
         '你会看到它依次打开文件、阅读代码、修改代码。每次修改都会在编辑器中显示 diff（绿色新增、红色删除）。')

add_step(6, '观察 Agent 改文件',
         'Agent 正在修改 export.js。注意观察它改了什么：\n'
         '• 读取原始数据 → 按月份分组\n'
         '• 为每个月创建一个 Sheet\n'
         '• 在每个 Sheet 底部添加合计行\n'
         '• 保留原有列格式',
         '屏幕上会显示实时的 diff 对比。改完后 Agent 会自动保存文件。')

add_step(7, 'Agent 自动跑验证',
         'Agent 改完代码后，会自动在终端中运行测试命令。',
         '终端面板会弹出，显示 npm run test:export 的执行过程。如果测试通过，显示绿色「PASS」字样。')

add_step(8, '（如果测试失败）观察 Agent 自修',
         '如果测试失败，Agent 会读取报错信息，回到「想计划」步骤，修改代码后重试。',
         '你会看到 Agent 说「我遇到了一个错误，正在修复…」然后再次修改代码并重跑测试。这是 Agent 最值钱的能力——自我纠错。')

add_step(9, '验收 Diff',
         'Agent 完成任务后，打开 Git 面板（源代码管理图标），查看所有修改的文件。',
         '屏幕上显示改动的文件列表。点击每个文件可以看到详细的 diff。确认改动范围合理——只改了导出逻辑，没有动其他无关文件。')

add_step(10, '提交代码',
         '验收无误后，输入提交信息（如「feat: 日报导出按月分组」），提交代码。',
         '代码提交成功。从下任务到改完上线，一共约 10 分钟。')

add_para('')
add_highlight_box('讲师心得',
    '这个案例的关键不是代码本身有多复杂，而是让学员看到：① 你只需要说目标（不是步骤）；② Agent 会自己拆、自己改、自己测；③ 报错了它会自己修。这是 L3 和 L2 的根本区别。')

doc.add_page_break()

# ══════════════════════════════════════════════════════════
# 第4章 dsh 详解 + 案例B
# ══════════════════════════════════════════════════════════
doc.add_heading('第4章 dsh 详解 + 案例B（10步手把手）', level=1)

doc.add_heading('4.1 运行架构', level=2)
add_para('dsh 分为三层：')
add_para('')
add_para('🖥️ 第一层：你的浏览器 · dsh 工作台', bold=True, size=12)
add_bullet('打开网址就能用，不用装任何东西')
add_bullet('在这里输入任务、实时围观干活过程、随时插话补充')
add_para('')
add_para('⚙️ 第二层：Harness 编排引擎', bold=True, size=12)
add_bullet('大脑和手脚的调度中心')
add_bullet('拆解任务、调度插件工具、试错重来')
add_bullet('逐条记录轨迹（Trajectory）—— 这是 dsh 最大的卖点')
add_para('')
add_para('☁️ 第三层：DeepSeek 大模型', bold=True, size=12)
add_bullet('跑在 Azure 上，数据不出境、合规')
add_bullet('负责「想」：理解、决策、生成')
add_para('')
add_para('💡 和 VS Code 最大的区别：dsh 的手脚不在你电脑上，在云端沙箱里干活，所以更安全可控。', bold=True,
         color=RGBColor(0x27, 0xD2, 0xBF))

doc.add_heading('4.2 Trajectory（行车记录仪）', level=2)
add_para('dsh 最独特的功能。它会记录 Agent 的每一步操作：')
add_table(
    ['时间', '动作', '详情'],
    [['T+0s', '📥 收到任务', '汇总本月生产日报，来源：daily.csv'],
     ['T+3s', '🧠 拆解计划', '3 个步骤：读数据 → 统计 → 生成 Excel'],
     ['T+8s', '🔧 调用插件', '读取月度数据.csv（大小：2.3MB，行数：1,240 行）'],
     ['T+15s', '✍️ 生成文件', '日报_9月.xlsx（4 个 Sheet：汇总 + 设备A + 设备B + 异常）'],
     ['T+18s', '✅ 任务完成', '全程可回放审计']]
)

doc.add_heading('4.3 案例B：daily.csv → 日报Excel（10步手把手）', level=2)
add_para('对应时间线：09:30 · 把全月 daily.csv 跑成日报 Excel', bold=True, size=12,
         color=RGBColor(0x27, 0xD2, 0xBF))
add_para('背景：车间每天产生一条数据记录在 daily.csv 中（设备号、产量、停机时间），月底需要汇总成日报 Excel。'),
add_para('')
add_para('准备材料', bold=True, size=12)
add_para('daily.csv 样例格式：', size=11, bold=True)
add_table(
    ['日期', '设备号', '产量', '停机时间(分钟)'],
    [['2026-09-01', 'CNC-01', '850', '15'], ['2026-09-01', 'CNC-02', '920', '0'],
     ['2026-09-02', 'CNC-01', '780', '30'], ['2026-09-02', 'CNC-02', '950', '5'],
     ['…', '…', '…', '…']]
)
add_para('')
add_para('操作步骤', bold=True, size=14)

add_step(1, '打开 dsh 工作台',
         '在浏览器中打开 dsh 工作台网址。如果是首次使用，可能需要登录（公司账号 / Azure 认证）。',
         '屏幕上显示一个简洁的对话界面，类似 ChatGPT 但多了几个功能按钮（上传文件、插件管理）。')

add_step(2, '上传 daily.csv 文件',
         '点击上传按钮，选择 daily.csv 文件上传到工作台。',
         '上传成功后，文件名会显示在对话区，系统提示「文件已接收」。dsh 会自动解析文件结构，预览前 5 行数据。')

add_step(3, '输入任务提示词（四段式）',
         '在对话输入框中输入：\n'
         '① 目标：基于 daily.csv 生成车间日报 Excel\n'
         '② 上下文：daily.csv 含日期、设备号、产量、停机时间四列\n'
         '③ 约束：产量低于 80% 标红；按设备号分 Sheet；不修改原始 csv\n'
         '④ 完成标准：输出 report.xlsx，含合计行、异常标注，能直接打开',
         '输入后按回车，dsh 开始工作。')

add_step(4, '观察 dsh 拆解步骤',
         'dsh 会在工作台中展示它拆解的计划。',
         '屏幕上显示类似以下的步骤列表：\n'
         'Step 1: 读取并解析 daily.csv\n'
         'Step 2: 按设备号分组统计数据\n'
         'Step 3: 计算各设备产量、停机时间、良率\n'
         'Step 4: 生成 Excel 文件，每个设备一个 Sheet\n'
         'Step 5: 添加异常标注（产量<80% 标红）\n'
         'Step 6: 输出 report.xlsx')

add_step(5, '逐步执行，观察实时日志',
         'dsh 开始逐个执行步骤。右侧的 Trajectory 面板实时更新。',
         '屏幕上 Trajectory 面板逐行滚动：\n'
         '📥 收到任务：汇总本月生产日报\n'
         '🧠 拆解计划：6 个步骤\n'
         '🔧 调用插件：读取 daily.csv …  ✓\n'
         '📊 统计：按设备号分组 …  ✓\n'
         '✍️ 生成文件：report.xlsx …  ✓\n'
         '每一步后面都有绿色 ✓ 表示成功。')

add_step(6, '处理权限确认（如有）',
         '如果 dsh 需要访问某些资源或执行写操作，它会请求确认。',
         '屏幕上弹出确认对话框，例如「需要写入 report.xlsx 到输出目录，是否允许？」点击「允许」。')

add_step(7, '查看最终结果',
         'dsh 完成任务后，在工作台中显示生成的文件。',
         '屏幕上显示「任务完成！report.xlsx 已生成。」文件可直接点击下载。')

add_step(8, '回放 Trajectory',
         '在 Trajectory 面板中，点击「回放」按钮，逐帧查看每一步的执行过程。',
         '屏幕上从第 1 步开始重放，每一步都显示当时的状态、输入、输出。这是审计的关键功能。')

add_step(9, '下载并验证 Excel',
         '下载 report.xlsx，用 Excel 打开验证。',
         '确认内容：\n'
         '• 多个 Sheet（汇总 / CNC-01 / CNC-02 / …）\n'
         '• 每个 Sheet 底部有合计行\n'
         '• 产量低于 80% 的行已标红\n'
         '• 文件能正常打开，没有乱码')

add_step(10, '（可选）保存为 Skill',
         '如果这个流程以后会反复使用，可以在 dsh 中保存为 Skill。',
         '点击「保存为 Skill」，命名「生成日报」。以后只需输入「生成日报」即可触发整个流程，不用再写提示词。')

add_para('')
add_highlight_box('讲师心得',
    '这个案例的重点是让学员看到：① dsh 不用装任何东西，浏览器打开就能用；② 每一步都有行车记录仪，出了问题查得到；③ 可以把流程存成 Skill，以后一句话就能跑。')

doc.add_page_break()

# ══════════════════════════════════════════════════════════
# 第5章 同一项目·两工具对比
# ══════════════════════════════════════════════════════════
doc.add_heading('第5章 同一项目·两工具对比 + 接力时间线 + 常见误区', level=1)

doc.add_heading('5.1 同一项目：VS Code vs dsh 结果差异对比', level=2)
add_para('同一个需求「把 daily.csv 生成日报 Excel」，两工具怎么干、结果有什么不同？')
add_para('')
add_table(
    ['对比维度', 'VS Code Agent', 'dsh'],
    [['交互方式', '编辑器内 Ctrl+I 对话', '浏览器打开工作台，对话式下单'],
     ['安装要求', '需要 VS Code + Copilot 插件', '无需安装，浏览器打开即可'],
     ['手脚位置', '本地电脑（你电脑上的文件）', '云端沙箱（文件上传到云端）'],
     ['执行环境', '你的电脑终端', '云端隔离沙箱'],
     ['数据安全', '数据不出本地', '数据在云端处理，Azure 合规'],
     ['可追溯性', '❌ 无内置行车记录仪', '✅ Trajectory 全程记录'],
     ['试错能力', '✅ 自动试错重来', '✅ 自动试错重来'],
     ['完成时间', '约 5-10 分钟', '约 15-30 秒（纯云端执行）'],
     ['输出位置', '本地项目目录', '云端沙箱，需下载'],
     ['适合场景', '改代码、调试、开发', '批量数据处理、报表生成'],
     ['复杂任务', '依赖本地计算资源', '云端算力，不受本地限制'],
     ['多人协作', '单人开发场景', '可分享 Trajectory 给团队审核']]
)

doc.add_heading('5.2 接力时间线（一天中的分工）', level=2)
add_para('改造早上的需求，三个工具接力完成一天的工作：')
add_para('')
add_table(
    ['时间', '工具', '任务', '结果'],
    [['08:50', '💻 VS Code Agent', '班长说导出要按月分组——改代码', '10 分钟改完上线'],
     ['09:30', '🛠️ dsh 工作台', '把全月 daily.csv 生成日报 Excel', '全程可追溯'],
     ['17:00', '🏛️ Hermes', '到点提醒班长交日报，收到后自动核对汇总', '没人盯着也在干'],
     ['周五 17:30', '🏛️ Hermes', '翻出五天日报+格式偏好，自动生成周报', '越用越懂你']]
)
add_para('')
add_para('🎯 不是三选一，是各干各的擅长事：改代码找 VS Code、跑数据找 dsh、盯流程找 Hermes。', bold=True,
         color=RGBColor(0x6C, 0x5C, 0xE7))

doc.add_heading('5.3 常见误区', level=2)
add_table(
    ['误区', '事实'],
    [['工具越贵越好', '适合场景的才是最好的。改代码用 VS Code 比 dsh 快，跑数据 dsh 比 VS Code 稳'],
     ['AI 能一次搞定', 'Agent 是实习生，需要清晰的指示和适当的监督。提示词质量决定结果质量'],
     ['有了 AI 就不用学编程', 'AI 是放大器，不是替代品。懂编程的人用 AI 效率翻倍，不懂的人用 AI 容易踩坑'],
     ['一个工具能干所有事', 'VS Code、dsh、Hermes 各有所长，组合使用效果最好'],
     ['训练专属模型才有用', '90% 的场景靠规则文件 + Skill 就够了，微调是最后的手段']]
)

doc.add_page_break()

# ══════════════════════════════════════════════════════════
# 第6章 Hermes Agent 详解
# ══════════════════════════════════════════════════════════
doc.add_heading('第6章 Hermes Agent 详解', level=1)

doc.add_heading('6.1 运行架构', level=2)
add_para('Hermes 和前两位气质完全不同——它是「常驻的远程员工」。')
add_para('')
add_para('📱 入口层：消息软件', bold=True, size=12)
add_bullet('Telegram / 飞书 / 钉钉 / CLI')
add_bullet('发条消息就是下任务')
add_bullet('干活过程直播到对话里')
add_bullet('干完直接在群里交结果')
add_para('')
add_para('🏛️ 核心层：常驻服务器', bold=True, size=12)
add_bullet('7×24 在线，替你记着一切')
add_bullet('MEMORY.md：长期记忆，干过的事都记得')
add_bullet('USER.md：你的偏好规矩，学一次就记住')
add_bullet('技能库：好用的流程自动沉淀成技能')
add_para('')
add_para('🛠️ 执行层：大脑与手脚', bold=True, size=12)
add_bullet('OpenRouter 接入 200+ 模型，随便换')
add_bullet('六种终端：本地 / Docker / SSH / …')
add_bullet('MCP 工具生态随便接')

doc.add_heading('6.2 工作流程', level=2)
add_table(
    ['步骤', '说明'],
    [['1', '💬 群里收到任务（如「帮我看下今天的产量数据」）'],
     ['2', '📖 翻记忆定方案（查 USER.md 知道你偏好什么格式，查 MEMORY.md 知道之前怎么干的）'],
     ['3', '🧠 选模型拆步骤（决定用哪个模型、拆成几个步骤）'],
     ['4', '🛠️ 调工具干活（读数据库、生成报表、发结果）'],
     ['5', '📤 群里交结果（直接把报表发到群里，@你）'],
     ['6', '↺ 写入长期记忆（把这次学到的经验写回 MEMORY.md）']]
)
add_para('')
add_para('💡 最大区别：前两位是「你开着它才干活」，Hermes 是它一直在——今天教它的规矩，明天还记得。', bold=True,
         color=RGBColor(0xFF, 0xB8, 0x4D))

doc.add_heading('6.3 适用场景', level=2)
add_bullet('定时任务：每天 17:00 提醒班长交日报，收到后自动核对汇总')
add_bullet('周报自动生成：周五翻出五天日报+格式偏好，自动生成周报')
add_bullet('异常监控：设备产量低于阈值时自动报警并通知相关人员')
add_bullet('知识沉淀：把好用的流程存成技能，团队共享')

doc.add_page_break()

# ══════════════════════════════════════════════════════════
# 第7章 Claude Code 与 Codex
# ══════════════════════════════════════════════════════════
doc.add_heading('第7章 Claude Code 与 Codex 一览', level=1)
add_para('这两款工具不在现场演示范围内，但作为业界标杆值得了解。理解了前三章的概念框架，它们一听就懂。')

doc.add_heading('7.1 Claude Code', level=2)
add_para('出品方：Anthropic')
add_table(
    ['属性', '说明'],
    [['身份', '终端工程师——住在命令行里的代码助手'],
     ['界面', '终端（Terminal），输入 claude "你的任务"'],
     ['手脚位置', '你的电脑（本地文件系统 + 终端）'],
     ['特点', '整个项目代码都在它眼前，擅长一口气干长活'],
     ['规矩文件', 'CLAUDE.md 记项目规矩，团队共享一套约定'],
     ['一句话定位', '≈ 更强的「VS Code Agent」——大脑在云端，手脚还在你的电脑里']]
)

doc.add_heading('7.2 Codex', level=2)
add_para('出品方：OpenAI')
add_table(
    ['属性', '说明'],
    [['身份', '云端小分队——多个任务同时开工'],
     ['界面', '浏览器 / API'],
     ['手脚位置', '云端沙箱（多个沙箱 + 自动发 PR）'],
     ['特点', '多个任务在云端同时开工，互不干扰；你只管提需求，回来验收就行'],
     ['输出', '干完自动发 Pull Request 等你审'],
     ['一句话定位', '≈ 云端的「dsh 同类」——大脑手脚都在云上，成果送回来']]
)
add_para('')
add_para('🎯 大脑都在云端，区别只是壳在哪——编辑器里、终端里、浏览器里、服务器上，本质都是同一个「想→干→看→重来」循环。', bold=True,
         color=RGBColor(0x6C, 0x5C, 0xE7))

doc.add_page_break()

# ══════════════════════════════════════════════════════════
# 第8章 现场演示流程与时间点
# ══════════════════════════════════════════════════════════
doc.add_heading('第8章 现场演示流程与时间点', level=1)

doc.add_heading('8.1 45 分钟分享议程表', level=2)
add_table(
    ['时间', '环节', '内容', '幻灯片页数'],
    [['00:00-03:00', '开场', '自我介绍 + 分享目标 + 一句话概括', 'P1 封面'],
     ['03:00-06:00', '核心公式', 'Agent = 大脑 + 手脚，选工具的本质', 'P2 核心公式'],
     ['06:00-10:00', '三位主角', 'VS Code / dsh / Hermes 名片发放', 'P3 三位主角'],
     ['10:00-14:00', 'VS Code 架构', '云端大脑 + 本地手脚 + 6 步旅程', 'P4 VS Code 架构'],
     ['14:00-18:00', 'dsh 架构', '三层架构 + Trajectory 行车记录仪', 'P5 dsh 架构'],
     ['18:00-21:00', 'Hermes 架构', '常驻服务器 + 持久记忆 + 6 步流程', 'P6 Hermes 架构'],
     ['21:00-23:00', '三种干活方式', 'L1 Tab/L2 对话/L3 Agent', 'P7 三级跃迁'],
     ['23:00-26:00', '🔥 实战时间线', '同一个案例的三者接力——重点！', 'P8 实战时间线'],
     ['26:00-28:00', 'Agent 工作循环', '想→干→看→不行再重来', 'P9 Agent 循环'],
     ['28:00-31:00', '三方对比', '一张表看懂三者区别', 'P10 三方对比'],
     ['31:00-33:00', 'Claude Code/Codex', '扩展视野，加深对框架的理解', 'P11 Claude/Codex'],
     ['33:00-35:00', '提示词', '四段式框架 + 日报例子', 'P12 提示词'],
     ['35:00-37:00', '规则/Skill', '沉淀经验，训练专属 Agent', 'P13 规则沉淀'],
     ['37:00-38:00', 'MCP', '接上公司系统', 'P14 MCP'],
     ['38:00-39:00', '常见病', 'VS Code Agent 四病四处方', 'P15 常见病'],
     ['39:00-41:00', '落地路径', '四层路线图 + 安全红线', 'P16+P17 落地+安全'],
     ['41:00-45:00', 'Q&A', '开放提问 + 互动讨论', 'P18 Q&A']]
)

doc.add_heading('8.2 接入点（讲师可以切入的时机）', level=2)
add_para('分享中，根据现场气氛和学员状态，可以选择不同的切入点：')
add_para('')
add_table(
    ['时机', '切入方式', '适合场景'],
    [['P2 公式页', '问大家：你们觉得 AI 编程工具最核心的是什么？', '开场互动，激活思考'],
     ['P4 VS Code 页', '问大家：你们用过 Copilot 的 Tab 补全吗？那 Agent 模式呢？', '了解学员基础'],
     ['P7 三级跃迁', '问大家：你们现在用到了哪一级？', '摸底学员使用深度'],
     ['P8 时间线', '这是今天的重点——一个案例看懂三个工具怎么分工', '核心转折点，提神'],
     ['P12 提示词', '问大家：你们有没有觉得 AI 给的答案不对？——往往是因为提示词没写全', '解决痛点，共鸣'],
     ['P15 常见病', '问大家：你们遇到过哪些？举手统计', '互动环节，拉近距离'],
     ['P18 Q&A', '工具不在多，用对才灵。大家有什么问题？', '收尾，开放讨论']]
)

doc.add_heading('8.3 环境检查清单（演示前必做）', level=2)
add_para('以下项目请在分享前至少一天完成检查：')
add_table(
    ['#', '检查项', '状态'],
    [['1', '幻灯片 HTML 在本地打开正常（F11 全屏测试）', '☐'],
     ['2', 'VS Code 已安装最新版 Copilot 插件，已登录', '☐'],
     ['3', '测试项目已准备，能正常用 Ctrl+I 调出 Agent', '☐'],
     ['4', 'dsh 工作台网址可访问，已登录', '☐'],
     ['5', 'daily.csv 测试文件已上传到 dsh 工作台', '☐'],
     ['6', '投影仪/电视连接正常，分辨率适配', '☐'],
     ['7', '讲稿（本手册）已打印或打开在另一台设备上', '☐'],
     ['8', '网络连接正常（演示需要互联网访问模型）', '☐'],
     ['9', '音频设备正常（如有录播需求）', '☐'],
     ['10', '计时器准备（手机或电脑，45 分钟控制节奏）', '☐']]
)

doc.add_heading('8.4 故障预案', level=2)
add_table(
    ['故障', '预案'],
    [['Copilot 无法联网', '准备截屏/录屏视频备用，播放代替实机演示'],
     ['dsh 工作台打不开', '切换至本地 VS Code 演示，或播放录屏'],
     ['投影/电视显示异常', '提前准备 PDF 版幻灯片，确保至少能翻页'],
     ['网络中断', '准备离线版幻灯片（HTML 文件本地打开不需要网络），讲解概念部分'],
     ['时间不够', 'P11 Claude/Codex 可以跳过或极简带过，P14 MCP 可以合并到 P16 落地路径'],
     ['学员提问过多', '准备「停车区」白板，把问题记下来约定 Q&A 环节统一回答']]
)

doc.add_heading('8.5 daily.csv 样例数据（供演示用）', level=2)
add_para('以下为 daily.csv 的样例内容，可直接复制使用：')
add_para('')
add_table(
    ['日期', '设备号', '产量', '停机时间(分钟)'],
    [['2026-09-01', 'CNC-01', '850', '15'], ['2026-09-01', 'CNC-02', '920', '0'],
     ['2026-09-01', 'CNC-03', '780', '20'], ['2026-09-02', 'CNC-01', '910', '5'],
     ['2026-09-02', 'CNC-02', '880', '10'], ['2026-09-02', 'CNC-03', '950', '0'],
     ['2026-09-03', 'CNC-01', '670', '45'], ['2026-09-03', 'CNC-02', '930', '5'],
     ['2026-09-03', 'CNC-03', '890', '8'], ['2026-09-04', 'CNC-01', '850', '12'],
     ['2026-09-04', 'CNC-02', '960', '0'], ['2026-09-04', 'CNC-03', '720', '25'],
     ['2026-09-05', 'CNC-01', '890', '8'], ['2026-09-05', 'CNC-02', '910', '6'],
     ['2026-09-05', 'CNC-03', '840', '15']]
)

doc.add_page_break()

# ══════════════════════════════════════════════════════════
# 第9章 逐页讲稿（18页全）
# ══════════════════════════════════════════════════════════
doc.add_heading('第9章 逐页讲稿（18页全）', level=1)
add_para('以下每页对应幻灯片中的一组 <div class="notes">，是现场可直接念的讲稿文字。')
add_para('')

lecture_notes = [
    ('P1 封面', '开场白：今天不谈大道理，只讲两件事：一是这些工具分别是什么、怎么选；二是怎么把它们用到咱们工厂的实际工作里。全程用现场演示说话，每一步大家都看得到。'),
    ('P2 核心公式', '给大家一个万能公式：AI 编程工具 = 大脑 + 手脚。大脑就是模型，负责「想」；手脚就是外壳，英文叫 Harness，负责「干」。这正是 DeepSeek 官方的说法：Agent = Model + Harness。工具五花八门，但大脑其实就那几家，真正的差别在外壳。今天重点看两个外壳：VS Code 里的 Copilot，和 DeepSeek 自家的 dsh。'),
    ('P3 三位主角', '在讲怎么用之前，先给三位主角发张名片。第一位是 VS Code + Copilot Agent，微软出的，我们正在用，它住在编辑器里，是你的副驾驶，人在电脑前它帮你干活，但对话一结束基本就忘了。第二位是 dsh，DeepSeek 自家的外壳，Azure 合规，在浏览器里开工作台，不用装东西，最大的特点是每一步都有行车记录仪，叫 Trajectory。第三位是 Hermes Agent，Nous Research 今年 2 月刚开源的，它不住在你电脑上，跑在服务器或云端，有跨会话的持久记忆，干完活还会自动沉淀技能，相当于一个越用越强的远程数字员工。一句话区分：副驾驶、工作室、远程员工。'),
    ('P4 VS Code 架构', '这张图讲清 VS Code Agent 是怎么跑的。分两层：上层是云端的 Copilot 大模型，也就是大脑，负责想——理解任务、拆步骤、决定调什么工具、判断干完没有。下层是你电脑上的 VS Code，也就是手脚，负责干——接收任务、收集上下文（比如你打开了哪些文件、项目里的 copilot-instructions.md 规则）、执行大脑发回来的工具调用（读写文件、跑终端命令）、把结果再传回云端。中间这条管道就是它们的对话，两个光点一上一下闪烁代表数据往返。一次任务的旅程是 6 步：你下达任务 → VS Code 收集上下文 → 云端大脑想计划 → 返回工具调用 → VS Code 本地执行 → 结果回传，循环直到大脑说完成。这里有个安全关键点：大脑不碰你的文件，它只发指令，真正动手的是你电脑上的 VS Code，所以数据安全由你的本地环境决定。'),
    ('P5 dsh 架构', '再看 dsh 是怎么跑的，也是三层。第一层是你的浏览器，打开网址就是工作台，在这下任务、围观它干活。第二层是 Harness 编排引擎，这是 dsh 的核心，调度中心，一切皆插件：拆任务、调工具、试错重来，同时把每一步都记进 Trajectory。第三层是 DeepSeek 大模型，跑在 Azure 上，负责想，数据不出境，这是它能过我们公司合规的关键。右边这个面板就是 Trajectory，行车记录仪：收到任务、拆解计划、调用插件、生成文件、任务完成，每一步都有记录，可回放、可审计。和 VS Code 最大的区别：dsh 的手脚不在你电脑上，在云端沙箱里干活，所以更安全可控。'),
    ('P6 Hermes 架构', '最后看 Hermes Agent 是怎么跑的，它和前两位气质完全不同。左边是入口：它不住在你的编辑器里，而是住在 Telegram、飞书这些消息软件里，你在群里发条消息就是下任务，干活过程直播到对话里，干完直接群里交结果。中间是它的大本营：一台常驻服务器，7×24 在线。最重要的是记忆——MEMORY.md 存长期记忆，干过的事都记得；USER.md 存你的偏好，规矩教一次就记住；还有技能库，好用的流程会自动沉淀成技能，越用越强。右边是大脑与手脚：通过 OpenRouter 接 200 多个模型随便换，本地、Docker、SSH 六种终端都能当手脚，MCP 工具生态随便接。下面的流程转一圈：群里收到任务、翻记忆定方案、选模型拆步骤、调工具干活、群里交结果，最后把经验写回长期记忆——注意最后这步，这是它和前两位最大的不同：前两位是「你开着它才干活」，Hermes 是它一直在，今天教它的规矩，明天还记得，越用越懂你。'),
    ('P7 三级跃迁', 'Copilot 有三种干活方式，越往后你越省力。L1 是 Tab 补全，写一半它接一半，大家可能天天在用。L2 是对话，你问它答，改一小块。L3 才是今天的主角——Agent 自主干活：你只说目标，它自己拆任务、改文件、跑命令，报错了还会自己改，直到搞定。接下来所有演示都围绕 L3 展开。'),
    ('P8 实战时间线', '前面讲的都是单个工具，现在用一个真实案例把它们串起来——车间生产日报的一天。早上 8 点 50，早会上班长提了个需求：导出报表要按月分组。这种改代码的活交给 VS Code Agent：我在编辑器里一句话下任务，它自己改导出逻辑、自己跑一遍确认没改坏，10 分钟搞定上线。9 点半，要把全月的 daily.csv 跑成日报 Excel——这种批量数据的活交给 dsh 工作台：它自己拆步骤、跑数据、生成表格，最关键的是每一步都有行车记录仪，谁都能回放检查，出了问题查得到。下午 5 点，到点该收日报了——这种天天准点要盯的活交给 Hermes：它常驻服务器，到点自己在群里提醒班长交日报，收到后自动核对汇总，没有人盯着它也照样干。到了周五下班前，它还会翻出这一周五天的日报，加上你之前教过它的格式偏好，自动生成周报发到群里——而且这些规矩下周它还记得，越用越懂你。所以记住：不是三选一，改代码找 VS Code、跑数据找 dsh、盯流程找 Hermes，各干各的擅长事。后面的演示环节，我们就把 8 点 50 和 9 点半这两段现场演给大家看。'),
    ('P9 Agent 循环', 'Agent 自主干活，内部就是这个循环。第一步接任务，第二步想计划，第三步动手改代码，第四步跑一下验证，第五步看结果。如果结果对了就交作业；如果错了，它会带着报错信息回到第二步重新想，再来一轮。这个循环会一直转，直到做成或者达到最大次数。这就是为什么它像个实习生——会犯错，但会自己改。今天现场演示时，大家会看到它真的报错然后自己修。'),
    ('P10 三方对比', '这一张表把前面讲的全串起来了。身份上，VS Code Agent 是副驾驶，dsh 是工作室，Hermes 是远程员工。在哪跑：一个在你电脑的编辑器里，一个在浏览器打开的云端沙箱里，一个常驻服务器、飞书上就能派活。大脑：Copilot 用微软云端模型，dsh 接公司 Azure DeepSeek 数据不出境，Hermes 走 OpenRouter 两百多个模型随便换。记性差别最大：Copilot 会话结束基本忘，dsh 靠 Trajectory 任务内全程留痕，Hermes 有持久记忆越用越懂你。所以三者互补不是替代：日常写代码用 VS Code，团队可控任务用 dsh，全天候自动化交给 Hermes。'),
    ('P11 Claude/Codex', '除了刚才三位主角，业界还有两位标杆选手，理解了前面的内容，它们一听就懂。左边 Claude Code，Anthropic 出品，它住在终端里：你在命令行敲一句话，它读整个项目、改代码、跑测试，一口气把活干完。它像更强的 VS Code Agent——大脑在云端，手脚还在你电脑上，只是更耐干长活，还能用 CLAUDE.md 给整个团队统一项目规矩。右边 Codex，OpenAI 出品，思路完全不同：你提几个任务，它在云端开好几个沙箱同时开工，修 Bug 的修 Bug、写文档的写文档，互不干扰，干完自动发 Pull Request 等你验收。它就像云端的 dsh 同类。所以大家看，工具千千万，本质都是一个道理：云端大脑加一套壳，壳决定你在哪跟它打交道。会了前面三位，这两位也就会了。'),
    ('P12 提示词', '很多人说 AI 不好用，其实是提示词没写好。把提示词当成给实习生的任务单，写清楚四件事：目标是什么、背景信息有哪些、有什么约束不能碰、怎么算做好了。这四段写全了，AI 就不会乱猜。下面这个例子就是咱们工厂日报的真实任务单，一会儿现场演示就用它。'),
    ('P13 规则沉淀', '提示词是一次性的，每次都要重新写。要让 AI 真正变成咱们公司的，得把经验沉淀下来。第一是规则文件，比如 copilot-instructions.md，放在项目里，AI 每次干活自动读，不用你反复说代码规范、哪些文件不能碰。第二是 Skill，把一套常用操作封装成技能，一句话触发，比如「生成日报」Skill 内部已经把提示词四段式写好了。很多人以为训练专属 Agent 要花大钱微调模型，其实 90% 的场景靠规则 + Skill 就够了。'),
    ('P14 MCP', 'AI 本身只会聊天，要让它真的替我们干活，得给它接上公司的系统。MCP 就是干这个的，相当于给 AI 系上一条工具腰带：想查 MES 数据、查 ERP 库存、开工单、查文档，挂上对应的工具就行。但安全第一：权限最小化，只读的就给只读，能写的操作必须二次确认，绝不让 AI 碰它不该碰的系统。这是工厂上线 AI 的底线。'),
    ('P15 常见病', '很多同事反馈 VS Code 的 Agent 难用，其实就这四个常见病。第一，改的代码不规范，因为没给它立规矩——写个 copilot-instructions.md 就好。第二，不懂公司框架瞎猜，因为缺上下文——用 #file #codebase 把相关文件喂给它。第三，乱跑改了不该改的，因为权限太松——用 Plan 模式先看计划再执行。第四，越聊越乱，因为上下文装不下了——/compact 压缩或者开新会话。记住 Agent 是实习生不是神仙，四样给对了就好用。'),
    ('P16 落地路径', '工厂落地 AI 分四层。第一层规则层，写 copilot-instructions.md 立规矩，马上就能做。第二层知识层，用 RAG 把公司手册、SOP 喂给 AI 当背景，一两周见效。第三层工具层，用 MCP 接 MES、ERP，让 AI 能动手，按需接入。第四层才是模型层微调，改大脑本身——这是最后才考虑的。很多人一上来就说要训练专属模型、要微调，其实 90% 的场景靠前三层就够了，微调烧钱还未必有效。'),
    ('P17 安全红线', '最后给大家两样东西。左边是安全红线，四条不能碰：数据不出境、权限最小化、敏感数据脱敏、关键操作留痕。右边是 30 天行动清单：第一周写规则文件立规矩，第二周挑一个场景试 RAG，第三周接一个只读 MCP，第四周复盘推广。先求稳再求快，安全红线守住了，AI 才能在工厂真正跑起来。'),
    ('P18 Q&A', '今天的分享就到这里。最后送大家一句话：工具不在多，用对才灵。不用贪多，从一个小场景开始，比如用 Copilot 生成日报，让 AI 真正帮我们干活。大家有什么问题现在可以提，我们一起讨论。'),
]

for title, text in lecture_notes:
    doc.add_heading(title, level=3)
    add_para(text, size=11)

doc.add_page_break()

# ══════════════════════════════════════════════════════════
# 第10章 FAQ
# ══════════════════════════════════════════════════════════
doc.add_heading('第10章 FAQ（老板·IT·一线三视角）', level=1)

doc.add_heading('10.1 老板视角', level=2)
add_para('')
p = doc.add_paragraph()
r = p.add_run('Q1：这些工具安全吗？会不会把工厂数据泄露出去？')
r.bold = True; r.font.size = Pt(12); r.font.name = '微软雅黑'
r._element.rPr.rFonts.set(qn('w:eastAsia'), '微软雅黑')
add_para('A：dsh 部署在 Azure 上，通过公司合规认证，数据不出境。VS Code 的 Copilot 大脑不碰你的文件，只发指令，真正动手的是本地 VS Code。Hermes 可以自部署，数据完全自控。')
p = doc.add_paragraph()
r = p.add_run('Q2：投入产出比怎么样？值得花这个时间吗？')
r.bold = True; r.font.size = Pt(12); r.font.name = '微软雅黑'
r._element.rPr.rFonts.set(qn('w:eastAsia'), '微软雅黑')
add_para('A：规则文件（copilot-instructions.md）写一次永久生效，零成本。Skill 封装一次，团队人人能用。从一个小场景开始，比如日报生成，投入几小时，每周省下几小时。一个月内回本。')
p = doc.add_paragraph()
r = p.add_run('Q3：同事抗拒学习怎么办？')
r.bold = True; r.font.size = Pt(12); r.font.name = '微软雅黑'
r._element.rPr.rFonts.set(qn('w:eastAsia'), '微软雅黑')
add_para('A：不要一步到位推 L3 Agent。先让同事从 L1 Tab 补全开始用，自然过渡到 L2 对话，再逐步升级到 L3。选一个场景先试，让同事看到效果比说教有效。')

doc.add_heading('10.2 IT 视角', level=2)
add_para('')
p = doc.add_paragraph()
r = p.add_run('Q1：dsh 的 Azure 部署需要什么配置？')
r.bold = True; r.font.size = Pt(12); r.font.name = '微软雅黑'
r._element.rPr.rFonts.set(qn('w:eastAsia'), '微软雅黑')
add_para('A：需要 Azure 订阅，申请 DeepSeek 模型部署。数据存储在 Azure 区域，合规可控。具体配置可联系 DeepSeek 商务获取。')
p = doc.add_paragraph()
r = p.add_run('Q2：Hermes 自部署需要什么资源？')
r.bold = True; r.font.size = Pt(12); r.font.name = '微软雅黑'
r._element.rPr.rFonts.set(qn('w:eastAsia'), '微软雅黑')
add_para('A：一台 Linux 服务器（4C8G 起步），Docker 环境，配置 OpenRouter API Key。开源 MIT 协议，无 License 费用。')
p = doc.add_paragraph()
r = p.add_run('Q3：MCP 接入公司系统（MES/ERP）的安全风险？')
r.bold = True; r.font.size = Pt(12); r.font.name = '微软雅黑'
r._element.rPr.rFonts.set(qn('w:eastAsia'), '微软雅黑')
add_para('A：权限最小化原则——只读接口不给写权限，写操作必须二次确认。建议先在测试环境验证，再逐步上线生产。')

doc.add_heading('10.3 一线同事视角', level=2)
add_para('')
p = doc.add_paragraph()
r = p.add_run('Q1：我 VS Code 用得不多，能用这些工具吗？')
r.bold = True; r.font.size = Pt(12); r.font.name = '微软雅黑'
r._element.rPr.rFonts.set(qn('w:eastAsia'), '微软雅黑')
add_para('A：dsh 不需要任何编程基础，浏览器打开就能用，说中文就能下任务。VS Code 需要一点基础，但从 L1 Tab 补全开始，门槛很低。')
p = doc.add_paragraph()
r = p.add_run('Q2：AI 写出来的代码我能用吗？会不会有坑？')
r.bold = True; r.font.size = Pt(12); r.font.name = '微软雅黑'
r._element.rPr.rFonts.set(qn('w:eastAsia'), '微软雅黑')
add_para('A：AI 生成代码需要人工审核，就像实习生写的代码需要师父 review 一样。但正因为有 Trajectory（dsh）和 Plan 模式（VS Code），你可以看到它每一步做了什么，复审比从头写快得多。')
p = doc.add_paragraph()
r = p.add_run('Q3：我每天的工作就是报表，怎么用这些工具？')
r.bold = True; r.font.size = Pt(12); r.font.name = '微软雅黑'
r._element.rPr.rFonts.set(qn('w:eastAsia'), '微软雅黑')
add_para('A：这正是 dsh 最擅长的场景。把日常报表流程封装成 Skill，以后每天一句话「生成日报」，它自己跑数据、出报表、发邮件。你只需要验收就行。')

doc.add_page_break()

# ══════════════════════════════════════════════════════════
# 第11章 术语词典
# ══════════════════════════════════════════════════════════
doc.add_heading('第11章 术语词典', level=1)
add_table(
    ['术语', '英文', '解释'],
    [['Agent', 'AI Agent', '能自主感知环境、做决策、执行操作的 AI 程序。本文中 ≈ AI 编程工具'],
     ['大模型', 'Large Language Model (LLM)', 'AI 的大脑，负责理解语言和生成代码。如 GPT-4、DeepSeek'],
     ['Harness', 'Harness', 'AI 的外壳/框架，负责执行工具调用。DeepSeek 用词：Agent = Model + Harness'],
     ['Copilot', 'GitHub Copilot', '微软/GitHub 的 AI 编程助手，嵌入 VS Code 使用'],
     ['dsh', 'DeepSeek Harness', 'DeepSeek 官方的 Agent 外壳，浏览器工作台，支持 Trajectory'],
     ['Hermes', 'Hermes Agent', 'Nous Research 开源 Agent，支持持久记忆和多终端'],
     ['Claude Code', 'Claude Code', 'Anthropic 的终端 Agent，CLI 交互'],
     ['Codex', 'OpenAI Codex', 'OpenAI 的云端 Agent，沙箱执行 + 自动 PR'],
     ['Trajectory', 'Trajectory', 'dsh 的车记录仪，记录 Agent 每一步操作的详细日志'],
     ['MCP', 'Model Context Protocol', 'AI 连接外部工具的标准协议，相当于 AI 的「USB 接口」'],
     ['RAG', 'Retrieval-Augmented Generation', '检索增强生成，让 AI 在回答时参考外部知识库'],
     ['Skill', 'Skill', '封装好的可复用能力包，一句话触发，内部已写好提示词和流程'],
     ['提示词', 'Prompt', '你给 AI 的指令/任务描述。好的提示词 = 四段式：目标+上下文+约束+完成标准'],
     ['规则文件', 'Rules File', '放在项目中的 .md 文件，AI 每次干活自动读取，如 copilot-instructions.md'],
     ['Tab 补全', 'Tab Completion', 'AI 根据上下文自动补全代码，按 Tab 接受'],
     ['Agent 模式', 'Agent Mode', 'AI 自主干活模式，会自己拆任务、改代码、跑命令、试错重来'],
     ['Plan 模式', 'Plan Mode', 'Agent 先展示计划，你批准后再执行，更可控'],
     ['沙箱', 'Sandbox', '隔离的执行环境，确保 AI 的操作不会影响宿主机'],
     ['OpenRouter', 'OpenRouter', '统一的 AI 模型 API 网关，一个接口接 200+ 模型'],
     ['Azure', 'Microsoft Azure', '微软云平台，dsh 部署在 Azure 上满足公司合规要求'],
     ['MES', 'Manufacturing Execution System', '制造执行系统，工厂的生产管理核心系统'],
     ['ERP', 'Enterprise Resource Planning', '企业资源计划系统，管理物料/订单/财务等']]
)

add_para('')
add_para('─' * 60, size=9, color=RGBColor(0xCC, 0xCC, 0xCC))
add_para('《AI 编程工具分享·讲师手册》完', size=14, bold=True,
         color=RGBColor(0x6C, 0x5C, 0xE7), align=WD_ALIGN_PARAGRAPH.CENTER, space_before=20)
add_para('配合幻灯片：index.html（18页）', size=11,
         color=RGBColor(0x99, 0x99, 0x99), align=WD_ALIGN_PARAGRAPH.CENTER)
add_para('生成日期：2026-09-07', size=11,
         color=RGBColor(0x99, 0x99, 0x99), align=WD_ALIGN_PARAGRAPH.CENTER)

# ── 保存 ──────────────────────────────────────────
output_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'instructor-handbook.docx')
doc.save(output_path)
print(f'✅ 文档已生成: {output_path}')
print(f'   文件大小: {os.path.getsize(output_path) / 1024:.1f} KB')