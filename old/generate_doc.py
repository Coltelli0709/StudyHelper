#!/usr/bin/env python3
"""
智能学习助手设计文档生成脚本
——理解驱动型认知风格适配方案
运行方式: python generate_doc.py
"""

from docx import Document
from docx.shared import Inches, Pt, Cm, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml.ns import qn, nsdecls
from docx.oxml import parse_xml
import os

doc = Document()

# ──────────────────────────────────────────────
# 全局样式设置
# ──────────────────────────────────────────────
style = doc.styles['Normal']
font = style.font
font.name = '微软雅黑'
font.size = Pt(11)
style.element.rPr.rFonts.set(qn('w:eastAsia'), '微软雅黑')

for i in range(1, 4):
    hs = doc.styles[f'Heading {i}']
    hs.font.name = '微软雅黑'
    hs.element.rPr.rFonts.set(qn('w:eastAsia'), '微软雅黑')
    hs.font.color.rgb = RGBColor(0x1A, 0x56, 0xDB)

doc.styles['Heading 1'].font.size = Pt(18)
doc.styles['Heading 2'].font.size = Pt(14)
doc.styles['Heading 3'].font.size = Pt(12)

for section in doc.sections:
    section.top_margin = Cm(2.54)
    section.bottom_margin = Cm(2.54)
    section.left_margin = Cm(3.18)
    section.right_margin = Cm(3.18)


def add_para(text, bold=False, italic=False, size=None, color=None,
             alignment=None, space_after=Pt(6), space_before=Pt(0),
             indent=None):
    p = doc.add_paragraph()
    p.paragraph_format.space_after = space_after
    p.paragraph_format.space_before = space_before
    if alignment is not None:
        p.alignment = alignment
    if indent is not None:
        p.paragraph_format.left_indent = indent
    run = p.add_run(text)
    run.bold = bold
    run.italic = italic
    run.font.name = '微软雅黑'
    run._element.rPr.rFonts.set(qn('w:eastAsia'), '微软雅黑')
    if size:
        run.font.size = size
    if color:
        run.font.color.rgb = color
    return p


def add_bullet(text, level=0, bold_prefix=None):
    p = doc.add_paragraph(style='List Bullet')
    p.paragraph_format.left_indent = Cm(1.27 + level * 0.63)
    if bold_prefix:
        r = p.add_run(bold_prefix)
        r.bold = True
        r.font.name = '微软雅黑'
        r._element.rPr.rFonts.set(qn('w:eastAsia'), '微软雅黑')
        r.font.size = Pt(11)
        r2 = p.add_run(text)
        r2.font.name = '微软雅黑'
        r2._element.rPr.rFonts.set(qn('w:eastAsia'), '微软雅黑')
        r2.font.size = Pt(11)
    else:
        r = p.add_run(text)
        r.font.name = '微软雅黑'
        r._element.rPr.rFonts.set(qn('w:eastAsia'), '微软雅黑')
        r.font.size = Pt(11)
    return p


def add_table(headers, rows):
    table = doc.add_table(rows=1 + len(rows), cols=len(headers))
    table.style = 'Light Grid Accent 1'
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    for i, h in enumerate(headers):
        cell = table.rows[0].cells[i]
        cell.text = ''
        p = cell.paragraphs[0]
        r = p.add_run(h)
        r.bold = True
        r.font.size = Pt(10)
        r.font.name = '微软雅黑'
        r._element.rPr.rFonts.set(qn('w:eastAsia'), '微软雅黑')
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        shading = parse_xml(f'<w:shd {nsdecls("w")} w:fill="1A56DB"/>')
        cell._element.get_or_add_tcPr().append(shading)
        r.font.color.rgb = RGBColor(0xFF, 0xFF, 0xFF)
    for ri, row in enumerate(rows):
        for ci, val in enumerate(row):
            cell = table.rows[ri + 1].cells[ci]
            cell.text = ''
            p = cell.paragraphs[0]
            r = p.add_run(str(val))
            r.font.size = Pt(10)
            r.font.name = '微软雅黑'
            r._element.rPr.rFonts.set(qn('w:eastAsia'), '微软雅黑')
            p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    return table


def add_separator():
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(2)
    p.paragraph_format.space_after = Pt(2)
    run = p.add_run('─' * 60)
    run.font.color.rgb = RGBColor(0xCC, 0xCC, 0xCC)
    run.font.size = Pt(8)


# ════════════════════════════════════════════
# 封面
# ════════════════════════════════════════════
for _ in range(6):
    doc.add_paragraph()

add_para('智能学习助手设计文档',
         bold=True, size=Pt(26),
         alignment=WD_ALIGN_PARAGRAPH.CENTER,
         color=RGBColor(0x1A, 0x56, 0xDB))
add_para('—— 理解驱动型认知风格适配方案',
         size=Pt(14),
         alignment=WD_ALIGN_PARAGRAPH.CENTER,
         color=RGBColor(0x66, 0x66, 0x66))
doc.add_paragraph()
doc.add_paragraph()

info_items = [
    ('课程名称', '人工智能导论 / AI 相关课程'),
    ('项目类型', '个性化学习助手设计'),
    ('认知风格', '理解驱动型（Comprehension-Driven）'),
    ('日    期', '2026 年 5 月'),
]
table = doc.add_table(rows=len(info_items), cols=2)
table.alignment = WD_TABLE_ALIGNMENT.CENTER
for i, (k, v) in enumerate(info_items):
    c0 = table.rows[i].cells[0]
    c1 = table.rows[i].cells[1]
    c0.text = ''
    c1.text = ''
    r0 = c0.paragraphs[0].add_run(k)
    r0.bold = True
    r0.font.size = Pt(11)
    r0.font.name = '微软雅黑'
    r0._element.rPr.rFonts.set(qn('w:eastAsia'), '微软雅黑')
    c0.paragraphs[0].alignment = WD_ALIGN_PARAGRAPH.RIGHT
    r1 = c1.paragraphs[0].add_run(v)
    r1.font.size = Pt(11)
    r1.font.name = '微软雅黑'
    r1._element.rPr.rFonts.set(qn('w:eastAsia'), '微软雅黑')
    c1.paragraphs[0].alignment = WD_ALIGN_PARAGRAPH.LEFT

doc.add_page_break()

# ════════════════════════════════════════════
# 目录
# ════════════════════════════════════════════
doc.add_heading('目  录', level=1)
toc_items = [
    '一、项目概述 — 针对什么问题',
    '二、痛点分析 — 解决什么痛点',
    '三、核心功能与设计思路 — 如何解决痛点',
    '    3.1 认知画像引擎',
    '    3.2 概念解构与逻辑链构建',
    '    3.3 智能练习生成系统',
    '    3.4 错误溯源分析',
    '    3.5 知识图谱可视化',
    '    3.6 个性化学习路径推荐',
    '四、系统架构与技术方案',
    '五、实现效果与界面展示',
    '六、自我评价总结与展望',
]
for item in toc_items:
    add_para(item, size=Pt(12), space_after=Pt(4))

doc.add_page_break()

# ════════════════════════════════════════════
# 一、项目概述
# ════════════════════════════════════════════
doc.add_heading('一、项目概述 — 针对什么问题', level=1)

add_para('在当今的教育环境下，大多数在线学习平台和 AI 学习工具采用"标准化"的教学模式：'
         '所有学生看到相同的讲解顺序、相同的练习题、相同的反馈方式。'
         '这种"一刀切"的方式忽略了学习者之间根本性的认知风格差异，导致大量学习时间被浪费在不适配的学习方式上。',
         indent=Cm(0.74))

add_para('本设计针对以下核心问题：', bold=True, space_before=Pt(8))

problems = [
    ('认知风格被忽视：', '现有的 AI 学习助手极少对用户的学习风格进行建模。偏图像化、偏理解驱动、偏感知记忆等不同认知类型的学习者，面对的是完全相同的学习材料，导致"学不进去"、"记不住"的普遍困境。'),
    ('理解深度不足：', '大多数学习工具停留在"知识点讲解 + 刷题"的浅层交互，缺乏对概念背后逻辑链条的深入拆解。对于"理解驱动型"学习者而言，不能回答"为什么"的学习是无效的。'),
    ('反馈质量低下：', '常见的错误反馈仅停留在"答案错误"层面，无法定位错误的认知根源——是概念理解偏差、逻辑推理断裂、还是审题失误？缺乏认知层级的诊断，学生无法有针对性地修复知识漏洞。'),
    ('知识孤立化：', '学到的新知识点往往与已有的知识体系缺乏关联，形成"知识孤岛"。学习者难以构建系统的认知网络，导致知识的迁移和应用能力薄弱。'),
]
for prefix, content in problems:
    add_bullet(content, bold_prefix=prefix)

add_para('本设计试图将"理解驱动型认知风格"作为核心设计原则，构建一个真正适配特定学习风格的智能学习助手，'
         '使得学习过程从"被动接收信息"转变为"主动构建理解"。',
         indent=Cm(0.74), space_before=Pt(8))

doc.add_page_break()

# ════════════════════════════════════════════
# 二、痛点分析
# ════════════════════════════════════════════
doc.add_heading('二、痛点分析 — 解决什么痛点', level=1)

add_para('本项目的目标用户是具有"理解驱动型"认知风格的学习者（即通过理解原理、建立逻辑链条来学习的群体）。'
         '这类学习者在传统学习模式中面临以下六组核心痛点：',
         indent=Cm(0.74))

pain_points = [
    ('痛点一：无法"追根溯源"',
     '理解驱动型学习者遇到新概念时，本能的第一反应是"为什么是这样？"——而不是"记住它是什么"。'
     '然而大多数教材和 AI 助手的讲解方式是结论先行的陈述式讲解，'
     '无法按照学习者的思维惯性，从"为什么需要这个概念"→"它解决了什么问题"→"它是如何推理出来的"这样的逻辑链进行引导。'),
    ('痛点二：浅层解释无法满足深层需求',
     '当学习者追问"为什么"时，大多数 AI 助手只能给出预设好的 FAQ 式回答，缺乏根据当前理解水平动态调整解释深度的能力。'
     '理解驱动型学习者需要的是"可以将解释粒度调节到任意细节层次"的能力——从一句话概括到逐行推导，都能按需展开。'),
    ('痛点三：练习与认知层次不匹配',
     '标准化的练习题通常只考察"是否记住了答案"，而非"是否理解了逻辑"。'
     '对于理解驱动型学习者，需要的练习是能够暴露逻辑断点的——比如"解释为什么 B 步骤依赖于 A 前提"这样的推理类问题，'
     '而非简单的标准答案复述。'),
    ('痛点四：错误反馈缺乏认知诊断',
     '大部分学习系统只说"第 X 题错误，正确答案是 Y"。但理解驱动型学习者需要知道："你的错误源于概念 A 的某个子属性理解偏差，'
     '建议重新学习 A 的第 2 个推论。"——错误的根源诊断，比错误本身更有价值。'),
    ('痛点五：知识体系碎片化',
     '理解驱动型学习者天然倾向于建立"知识网络"——他们希望看到新知识点如何嵌入已有的认知框架中。'
     '但现有工具很少提供动态的知识图谱或概念关联可视化，导致学习过程缺乏全局视野。'),
    ('痛点六：学习路径"千人一面"',
     '每个理解驱动型学习者的知识网络结构不同——A 可能卡在概念 X，B 可能卡在概念 Y。'
     '但主流学习平台的学习路径是固定的，无法根据每个学习者的理解现状动态调整下一步学什么。'),
]
for title, desc in pain_points:
    add_para(title, bold=True, size=Pt(12), space_before=Pt(10), space_after=Pt(4),
             color=RGBColor(0x1A, 0x56, 0xDB))
    add_para(desc, indent=Cm(0.74))

doc.add_page_break()

# ════════════════════════════════════════════
# 三、核心功能与设计思路
# ════════════════════════════════════════════
doc.add_heading('三、核心功能与设计思路 — 如何解决痛点', level=1)

add_para('本系统围绕"理解驱动"这一核心认知风格，设计了六大功能模块，'
         '形成"认知画像 → 逻辑构建 → 理解验证 → 认知修复 → 知识关联 → 路径优化"的完整学习闭环。',
         indent=Cm(0.74))

# 3.1
doc.add_heading('3.1 模块一：认知画像引擎', level=2)
add_para('功能描述', bold=True, size=Pt(11), color=RGBColor(0x1A, 0x56, 0xDB), space_before=Pt(6))
add_para('通过初始测评问卷 + 持续行为分析，建立动态更新的用户认知模型。'
         '测评涵盖信息输入偏好（文本/图表/视频）、理解路径偏好（演绎/归纳/类比）、'
         '知识巩固方式（推理复述/习题练习/概念关联）等维度。',
         indent=Cm(0.74))
add_para('对应痛点', bold=True, size=Pt(11), color=RGBColor(0x1A, 0x56, 0xDB), space_before=Pt(6))
add_para('痛点一和痛点六。只有精准理解学习者的认知风格，后续所有功能才能真正实现"个性化适配"。'
         '认知画像不是静态标签，而是持续更新的动态模型。',
         indent=Cm(0.74))
add_para('设计思路', bold=True, size=Pt(11), color=RGBColor(0x1A, 0x56, 0xDB), space_before=Pt(6))
add_para('采用多维认知风格评估框架（参考 Felder-Silverman 模型），'
         '从信息加工（理解型/记忆型）、信息感知（直觉型/感觉型）、信息输入（视觉型/言语型）、'
         '信息组织（归纳型/演绎型）四个维度建立用户画像。'
         '每次交互后更新画像参数，使认知模型随学习行为不断校准。',
         indent=Cm(0.74))

# 3.2
doc.add_heading('3.2 模块二：概念解构与逻辑链构建', level=2)
add_para('功能描述', bold=True, size=Pt(11), color=RGBColor(0x1A, 0x56, 0xDB), space_before=Pt(6))
add_para('将每个知识点拆解为"动机层 → 定义层 → 推导层 → 应用层 → 关联层"五层逻辑结构。'
         '根据用户当前的认知画像，自动选择最合适的讲解路径和粒度。'
         '用户可以通过"追问"按钮不限次数地深入任意一层，直到获得满意的解释。',
         indent=Cm(0.74))
add_para('对应痛点', bold=True, size=Pt(11), color=RGBColor(0x1A, 0x56, 0xDB), space_before=Pt(6))
add_para('痛点一和痛点二。理解驱动型学习者需要"知其所以然"，'
         '五层解构框架保证了从"Why"到"What"到"How"的完整逻辑链条。',
         indent=Cm(0.74))
add_para('设计思路', bold=True, size=Pt(11), color=RGBColor(0x1A, 0x56, 0xDB), space_before=Pt(6))
add_para('以"反向设计"为核心理念——先回答"这个概念为何存在"（动机层），再给出精确定义（定义层），'
         '然后展示从定义到结论的完整推理过程（推导层），接着通过具体例子说明如何使用（应用层），'
         '最后将该概念与已学知识点建立连接（关联层）。'
         '每一层的文本中都嵌入"可追问点"，点击即可展开更细粒度的解释。',
         indent=Cm(0.74))

# 3.3
doc.add_heading('3.3 模块三：智能练习生成系统', level=2)
add_para('功能描述', bold=True, size=Pt(11), color=RGBColor(0x1A, 0x56, 0xDB), space_before=Pt(6))
add_para('基于 Bloom 认知目标分类法，自动生成六个认知层次的练习题：'
         '记忆（Recall）→ 理解（Explain）→ 应用（Apply）→ 分析（Analyze）→ 评价（Evaluate）→ 创造（Create）。'
         '对于理解驱动型学习者，系统自动提高"分析"和"评价"两类题目的比例。',
         indent=Cm(0.74))
add_para('对应痛点', bold=True, size=Pt(11), color=RGBColor(0x1A, 0x56, 0xDB), space_before=Pt(6))
add_para('痛点三。不再是"记住了吗"的测试，而是"理解了吗"的诊断。'
         '通过"分析类"题目（如"请解释某算法中 X 步骤的必要性"）'
         '和"评价类"题目（如"比较两种方法的优劣"）来深度验证理解。',
         indent=Cm(0.74))
add_para('设计思路', bold=True, size=Pt(11), color=RGBColor(0x1A, 0x56, 0xDB), space_before=Pt(6))
add_para('每个知识点预置多套题目模板，AI 根据用户当前的理解水平动态组合成个性化练习卷。'
         '练习过程中，用户的答题轨迹（包括思考时间、修改次数、犹豫区域）被完整记录，'
         '作为错误溯源分析的输入数据。',
         indent=Cm(0.74))

add_table(
    ['认知层次', '题目示例', '考察目标'],
    [
        ['记忆', '什么是梯度下降法？', '检查基本概念记忆'],
        ['理解', '用你自己的话解释梯度下降法与牛顿法的核心区别', '验证概念内化程度'],
        ['应用', '给定 MSE 损失函数，写出梯度下降的权重更新公式', '检验公式运用能力'],
        ['分析', '在非凸优化问题中，梯度下降可能遇到什么问题？原因是什么？', '诊断逻辑推理能力'],
        ['评价', '比较 SGD、Momentum、Adam 三种优化器在怎样的场景下各有优势', '评估综合分析能力'],
    ]
)
add_para('')

# 3.4
doc.add_heading('3.4 模块四：错误溯源分析', level=2)
add_para('功能描述', bold=True, size=Pt(11), color=RGBColor(0x1A, 0x56, 0xDB), space_before=Pt(6))
add_para('当用户答题错误时，系统不直接给出正确答案，而是引导用户走完"认知诊断"流程：'
         '定位错误类型 → 追溯认知根源 → 给出修复建议。',
         indent=Cm(0.74))
add_para('对应痛点', bold=True, size=Pt(11), color=RGBColor(0x1A, 0x56, 0xDB), space_before=Pt(6))
add_para('痛点四。将错误反馈从"对不对"升级为"为什么错 + 怎么修复"。',
         indent=Cm(0.74))
add_para('设计思路', bold=True, size=Pt(11), color=RGBColor(0x1A, 0x56, 0xDB), space_before=Pt(6))
add_para('构建三级错误分类体系：', indent=Cm(0.74))
err_types = [
    ('L1 — 表达错误：', '概念理解正确但表述不精确，建议查阅术语定义。'),
    ('L2 — 逻辑断裂：', '推理链条在某一步断开或跳跃，建议重新审视推导过程的第 N 步。'),
    ('L3 — 概念混淆：', '两个相似概念被混用，建议进行对比学习。'),
]
for prefix, content in err_types:
    add_bullet(content, bold_prefix=prefix)
add_para('每次错误后，系统生成一份"认知诊断报告"，包含错误类型、涉及的知识节点、'
         '以及针对性地推荐需要重新学习的知识点列表。',
         indent=Cm(0.74), space_before=Pt(4))

# 3.5
doc.add_heading('3.5 模块五：知识图谱可视化', level=2)
add_para('功能描述', bold=True, size=Pt(11), color=RGBColor(0x1A, 0x56, 0xDB), space_before=Pt(6))
add_para('以有向图的形式展示知识领域的完整结构：节点 = 知识点，边 = 逻辑依赖关系'
         '（如"前提→结论"、"包含→子概念"）。用户已掌握的知识点用绿色高亮，'
         '薄弱知识点用黄色标记，未学习的用灰色显示。',
         indent=Cm(0.74))
add_para('对应痛点', bold=True, size=Pt(11), color=RGBColor(0x1A, 0x56, 0xDB), space_before=Pt(6))
add_para('痛点五。理解驱动型学习者需要全局视野，知识图谱让他们直观地看到'
         '"我在哪里"、"我要去哪里"、"知识是怎样连接起来的"。',
         indent=Cm(0.74))
add_para('设计思路', bold=True, size=Pt(11), color=RGBColor(0x1A, 0x56, 0xDB), space_before=Pt(6))
add_para('图谱采用力导向布局（Force-Directed Layout），用户可拖拽、缩放、点击节点展开详情。'
         '点击任意节点，自动展开"概念解构"面板并显示该节点与相邻节点的逻辑关系。'
         '图谱本身也是一个导航工具——点击知识节点即可跳转到对应的学习内容。',
         indent=Cm(0.74))

# 3.6
doc.add_heading('3.6 模块六：个性化学习路径推荐', level=2)
add_para('功能描述', bold=True, size=Pt(11), color=RGBColor(0x1A, 0x56, 0xDB), space_before=Pt(6))
add_para('综合认知画像、知识图谱、错误诊断报告三个数据源，为每位学习者动态规划最优学习路径。'
         '路径推荐的优化目标不是"最短时间"，而是"最稳固的理解"——优先学习那些'
         '作为其他知识点基础的核心概念（即知识图谱中的"高中心性"节点）。',
         indent=Cm(0.74))
add_para('对应痛点', bold=True, size=Pt(11), color=RGBColor(0x1A, 0x56, 0xDB), space_before=Pt(6))
add_para('痛点六。每个学习者的知识"断点"不同，相同的学习路径意味着相同的盲区。'
         '个性化路径确保每个学习者从自己的薄弱环节出发，而非从预设的第 1 课出发。',
         indent=Cm(0.74))
add_para('设计思路', bold=True, size=Pt(11), color=RGBColor(0x1A, 0x56, 0xDB), space_before=Pt(6))
add_para('采用基于知识图谱的路径规划算法：', indent=Cm(0.74))
path_points = [
    '利用拓扑排序确定知识点之间的逻辑依赖关系',
    '标记用户在"认知诊断报告"中暴露的所有薄弱节点',
    '以薄弱节点为起点，反向追溯其依赖链上的所有前置知识点',
    '生成"前置补全 → 薄弱修复 → 拓展深化"三段式学习路径',
    '每完成一个学习节点，重新计算路径，实现动态调整',
]
for p in path_points:
    add_bullet(p)

doc.add_page_break()

# ════════════════════════════════════════════
# 四、系统架构与技术方案
# ════════════════════════════════════════════
doc.add_heading('四、系统架构与技术方案', level=1)
add_para('本系统采用前后端分离的架构设计方案，核心 AI 引擎基于大语言模型（LLM）进行二次开发。',
         indent=Cm(0.74))

doc.add_heading('4.1 整体架构', level=2)
add_para('系统分为四层：', space_before=Pt(6))
arch_layers = [
    ('交互层（前端）：', 'Web 应用（React/Next.js），支持知识图谱可视化（D3.js）、对话式交互、练习界面。'),
    ('服务层（后端）：', 'FastAPI 提供 REST API，负责用户管理、学习记录、对话管理。'),
    ('AI 引擎层：', '基于 LLM 的认知推理模块，包括概念解构引擎、练习生成引擎、错误溯源引擎。'),
    ('数据层：', '用户画像数据库（PostgreSQL）、知识图谱数据库（Neo4j）、学习行为日志（时序数据库）。'),
]
for prefix, content in arch_layers:
    add_bullet(content, bold_prefix=prefix)

doc.add_heading('4.2 AI 引擎核心设计', level=2)
add_para('AI 引擎采用"Prompt Chain + RAG"的技术路线：', space_before=Pt(6))
engine_points = [
    '概念解构引擎：通过结构化的 Chain-of-Thought Prompt，引导 LLM 按"动机→定义→推导→应用→关联"五层解构知识点',
    '练习生成引擎：基于 Bloom 分类法的 Prompt 模板 + RAG 检索教材内容，生成针对性练习题',
    '错误溯源引擎：利用 LLM 的推理能力分析用户的解题过程，定位逻辑断点和认知偏差',
    '学习路径推荐：基于 Neo4j 图数据库进行路径搜索，结合用户画像权重排序',
]
for p in engine_points:
    add_bullet(p)

doc.add_heading('4.3 数据流设计', level=2)
flow_steps = [
    'Step 1: 用户输入学习请求（如"解释反向传播"）',
    'Step 2: 认知画像引擎查询当前用户画像，确定讲解风格与粒度偏好',
    'Step 3: 概念解构引擎按画像偏好生成个性化讲解内容',
    'Step 4: 用户追问或切换模式（浏览/练习）',
    'Step 5: 练习引擎生成题目，用户作答',
    'Step 6: 错误溯源引擎分析答题过程，生成认知诊断报告',
    'Step 7: 知识图谱更新（标记掌握/薄弱节点）',
    'Step 8: 路径推荐引擎基于最新图谱调整学习路径',
]
for s in flow_steps:
    add_bullet(s)

doc.add_page_break()

# ════════════════════════════════════════════
# 五、实现效果与界面展示
# ════════════════════════════════════════════
doc.add_heading('五、实现效果与界面展示', level=1)
add_para('以下为系统核心界面的设计效果描述。由于本设计为方案设计阶段，'
         '此处以界面原型图和交互描述展示实现效果。',
         indent=Cm(0.74))

doc.add_heading('5.1 界面一：认知画像测评', level=2)
add_para('用户首次使用时，通过一套交互式测评问卷建立初始认知画像。'
         '测评以选择题和情景判断为主，约 10 分钟完成。'
         '完成后生成"认知风格雷达图"，直观展示四个维度的得分。',
         indent=Cm(0.74))
add_para('【示意图：认知风格雷达图】', bold=True,
         alignment=WD_ALIGN_PARAGRAPH.CENTER,
         color=RGBColor(0x66, 0x66, 0x66), space_before=Pt(8))
add_para('（四维雷达图：信息加工 85%、信息感知 72%、信息输入 60%、信息组织 78%'
         '——用户在此示例中被判定为"强理解驱动型"）',
         alignment=WD_ALIGN_PARAGRAPH.CENTER,
         italic=True, color=RGBColor(0x99, 0x99, 0x99))

doc.add_heading('5.2 界面二：概念解构对话', level=2)
add_para('这是系统的核心交互界面。左侧为知识图谱导航区，右侧为主对话区。'
         '用户输入问题后，AI 按"五层解构"生成回答，每层可点击展开/收起。'
         '用户可以在任意位置点击"追问"按钮，AI 会根据当前层级深入解释。',
         indent=Cm(0.74))
add_para('对话示例', bold=True, size=Pt(11), color=RGBColor(0x1A, 0x56, 0xDB), space_before=Pt(6))
add_para('【用户】什么是反向传播（Backpropagation）？', indent=Cm(0.74))
add_para('【AI — 动机层】在训练神经网络时，我们需要知道每个参数应该向哪个方向调整、调整多少，'
         '才能使损失函数最小化。反向传播就是为了高效计算这个梯度而设计的算法。⋯（点击展开更深层）',
         indent=Cm(0.74), italic=True, color=RGBColor(0x33, 0x33, 0x33))
add_para('【用户】💡 为什么需要用链式法则？', indent=Cm(0.74))
add_para('【AI — 推导层】因为神经网络的损失函数是多个函数复合的结果——'
         'L = Loss(Softmax(Linear(ReLU(Linear(X)))))⋯ 每一个"层"都是一个函数，'
         '要求 L 对第一层参数的导数，就必须逐层使用链式法则。',
         indent=Cm(0.74), italic=True, color=RGBColor(0x33, 0x33, 0x33))

doc.add_heading('5.3 界面三：智能练习与错误溯源', level=2)
add_para('练习界面分为两栏：左栏显示题目，右栏显示答题区和实时反馈。'
         '提交答案后，系统不会直接给出"对/错"，而是先展示"你的推理过程分析"——'
         '用不同颜色标注解题步骤中的正确部分（绿色）和可疑部分（橙色）。'
         '点击橙色部分，AI 会解释"这里为什么可能出问题"。',
         indent=Cm(0.74))
add_para('【错误溯源报告示例】', bold=True, size=Pt(11), color=RGBColor(0x1A, 0x56, 0xDB), space_before=Pt(6))
add_table(
    ['诊断项', '内容'],
    [
        ['错误类型', 'L2 — 逻辑断裂（逻辑推理链中断）'],
        ['断点位置', '从"计算损失对隐藏层的梯度"到"更新隐藏层权重"之间缺少了激活函数求导步骤'],
        ['涉及知识点', '链式法则、激活函数求导（Sigmoid 导数 = Sigmoid × (1 - Sigmoid)）'],
        ['修复建议', '建议重新学习"链式法则在神经网络中的应用"，重点关注中间变量求导'],
        ['推荐学习路径', '基础: 链式法则 → 中级: 计算图与自动求导 → 当前: 反向传播完整推导'],
    ]
)

doc.add_heading('5.4 界面四：知识图谱导航', level=2)
add_para('全屏知识图谱视图，以力导向图展示整个课程的知识网络。'
         '用户已完成节点以绿色圆点显示，薄弱节点以黄色圆点突出并带有脉冲动画，'
         '未学习节点为灰色。节点大小代表该知识点的重要性/中心性。'
         '点击任意节点可弹出该知识点的概览卡片，并一键跳转到对应的概念解构对话。',
         indent=Cm(0.74))
add_para('【示意图：知识图谱局部（深度学习方向）】', bold=True,
         alignment=WD_ALIGN_PARAGRAPH.CENTER,
         color=RGBColor(0x66, 0x66, 0x66), space_before=Pt(8))
add_para('线性回归(🟢) → 逻辑回归(🟢) → 感知机(🟡) → 多层感知机(⚪) → '
         '反向传播(🟡) → 梯度下降(🟢) → 优化器(⚪)',
         alignment=WD_ALIGN_PARAGRAPH.CENTER, italic=True, color=RGBColor(0x99, 0x99, 0x99))
add_para('（🟢 已掌握  🟡 薄弱  ⚪ 未学习）',
         alignment=WD_ALIGN_PARAGRAPH.CENTER, italic=True, color=RGBColor(0x99, 0x99, 0x99))

doc.add_page_break()

# ════════════════════════════════════════════
# 六、自我评价总结与展望
# ════════════════════════════════════════════
doc.add_heading('六、自我评价总结与展望', level=1)

doc.add_heading('6.1 设计总结', level=2)
add_para('本设计围绕"理解驱动型"认知风格，构建了一套从认知画像到知识图谱的完整学习助手方案。'
         '核心创新点包括：', indent=Cm(0.74))
summary_points = [
    ('认知风格优先的设计理念：', '将"理解驱动型"认知特征作为所有功能设计的出发点，而非在通用方案上加一层"个性化皮肤"。'),
    ('五层概念解构框架：', '从动机到关联的逻辑递进式讲解，符合理解驱动型学习者的认知路径。'),
    ('认知层级的错误诊断：', '将错误反馈从"标答对比"提升到"认知溯源"，从根本上修复知识漏洞。'),
    ('知识图谱驱动的学习路径：', '以可视化知识网络为基础，动态规划个性化学习路径，解决"学什么、怎么学"的决策问题。'),
]
for prefix, content in summary_points:
    add_bullet(content, bold_prefix=prefix)

doc.add_heading('6.2 设计不足', level=2)
limitations = [
    ('认知风格分类的精细化程度有限：', '当前的认知画像基于 Felder-Silverman 模型的四维分类，'
     '但实际学习者的认知风格是高度动态和情景依赖的——同一人在不同学科可能表现出不同风格。'
     '未来需要引入更细粒度的多模态行为分析。'),
    ('AI 生成内容的质量控制：', 'LLM 生成的概念解构和练习题存在"幻觉"风险。'
     '需要引入知识库约束（RAG）+ 人工审核机制来保证内容准确性和教育适宜性。'),
    ('缺少完整的实证验证：', '当前设计停留在方案阶段，尚未进行大规模用户实验来验证'
     '"理解驱动型适配"方案相比通用方案的效果提升程度。'),
    ('多模态支持不足：', '当前方案以文本对话为主，对于偏图像化风格的学习者适配有限。'
     '未来可以增加概念动画、交互式仿真等视觉化讲解方式。'),
]
for prefix, content in limitations:
    add_bullet(content, bold_prefix=prefix)

doc.add_heading('6.3 未来展望', level=2)
add_para('本设计的终极目标是让 AI 学习助手不仅能"因材施教"，更能"因思施教"——'
         '根据每个学习者独特的思维方式，构建最适配的"认知桥梁"。具体展望如下：',
         indent=Cm(0.74))
future_points = [
    '多模态认知适配：从纯文本扩展到图文、动画、交互式仿真，覆盖更多认知风格偏好',
    '群体智能：将学习者的认知画像和知识图谱以隐私保护的方式聚合，发现常见的"认知断点"模式，优化教学设计',
    '情感感知：结合学习者的表情、语调、交互节奏等信号，检测困惑、焦躁、倦怠等学习情绪，动态调节学习节奏',
    '终身学习助手：从单门课程扩展到跨学科知识网络，成为用户的"第二大脑"——不仅帮你学，更帮你"想"',
]
for p in future_points:
    add_bullet(p)

# 结语
doc.add_paragraph()
add_separator()
add_para('教育的核心不是传递信息，而是构建理解。'
         '理解驱动型学习助手的设计理念可以概括为一句话：不要告诉学习者"是什么"，'
         '而是引导他们发现"为什么"。',
         italic=True, size=Pt(12), alignment=WD_ALIGN_PARAGRAPH.CENTER,
         color=RGBColor(0x55, 0x55, 0x55))
add_separator()

# ──────────────────────────────────────────────
# 保存
# ──────────────────────────────────────────────
output_path = os.path.join(os.path.dirname(os.path.abspath(__file__)),
                           '智能学习助手设计文档.docx')
doc.save(output_path)
print(f'✅ 文档已保存至: {output_path}')
print(f'   文件大小: {os.path.getsize(output_path) / 1024:.1f} KB')
