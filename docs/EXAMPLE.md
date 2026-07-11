# 标题

# 1级标题

`# 1级标题` ***1级标题尽量不使用以符合W3C规范***

## 2级标题

`## 2级标题`

### 3级标题

`### 3级标题`

#### 4级标题

`#### 4级标题`

##### 5级标题

`##### 5级标题`

###### 6级标题

`###### 6级标题`

# 文本处理

**粗体** `**粗体**`
*斜体* `*斜体*`
~~删除线~~ `~~删除线~~`
上标^1^ `上标^1^`
下标~1~ `下标~1~`
`inline code` `` `inline code` ``
[超链接](faramita.online) `[超链接](faramita.online)`
***图片*** `![图片](https://raw.githubusercontent.com/Nobeta-Work/faramita-bbs-file/main/img/5b329102-c017-4d31-9f1d-7fcd47c17c31.jpg "图片title")`
![图片](https://raw.githubusercontent.com/Nobeta-Work/faramita-bbs-file/main/img/5b329102-c017-4d31-9f1d-7fcd47c17c31.jpg "图片title")

# 列表

***有序列表***

1. 有序列表第一行
2. 有序列表第二行
3. 1. 嵌套列表第一行
   4. 嵌套列表第二行
   5. 1. 嵌套嵌套列表
      2. 嵌套嵌套列表

```markdown
1. 有序列表第一行
2. 有序列表第二行
3. 1. 嵌套列表第一行
   4. 嵌套列表第二行
   5. 1. 嵌套嵌套列表
      2. 嵌套嵌套列表
```

***无序列表***

- 无序列表第一行
- 无序列表第二行
- - 嵌套列表第一行
  - 嵌套列表第二行
  - - 嵌套
    - 嵌套

```markdown
- 无序列表第一行
- 无序列表第二行
- - 嵌套列表第一行
  - 嵌套列表第二行
  - - 嵌套
    - 嵌套
```

***选择列表***

- [ ] 未完成
- [X] 已完成
- [/] 进行中
- [-] 已取消
- [>] 重新安排
- [<] 已安排
- [!] 重要
- [?] 疑问
- [i] 信息
- [S] 金额
- [*] 星标
- [b] 书签
- [""] 引用
- [n] 笔记
- [l] 位置
- [I] 想法
- [p] 优点
- [c] 缺点
- [u] 上升
- [d] 下降
- [r] 规则
- [t] 时间

```markdown
- [ ] 未完成
- [x] 已完成
- [/] 进行中
- [-] 已取消
- [>] 重新安排
- [<] 已安排
- [!] 重要
- [?] 疑问
- [i] 信息
- [S] 金额
- [`*`] 星标
- [b] 书签
- [""] 引用
- [n] 笔记
- [l] 位置
- [I] 想法
- [p] 优点
- [c] 缺点
- [u] 上升
- [d] 下降
- [r] 规则
- [t] 时间
```

# 块级结构

***引用***

> 《秦风·蒹葭》

```markdown
> 《秦风·蒹葭》
```

***表格***

| 学号  | 姓名  | 年龄  |
| --- | --- | --- |
| 1   | 小明  | 19  |
| 2   | 小红  | 18  |

```markdown
| 学号 | 姓名 | 年龄 |
| - | - | - |
| 1 | 小明 | 19 |
| 2 | 小红 | 18 |
```

***代码块***

```java
public class Main {
        public static void main(String[] args) {
                System.out.println("Hello World");
        }
}
```

````markdown
```java
public class Main {
        public static void main(String[] args) {
                System.out.println("Hello World");
        }
}
```
````

***分割线***

---

```markdown
--- # 或更多'-'
```

# 复杂结构支持

> 各类图的解析能力主要来自 [Mermaid](https://mermaid.nodejs.cn/) 图表工具，为 Vditor 编辑器自带功能。

## LaTeX公式

***行内公式***
质能方程是：$E = mc^2$ `质能方程是：$E = mc^2$`
***块级公式***

$$
\frac{-b \pm \sqrt{b^2 - 4ac}}{2a}
$$

```latex
$$
\frac{-b \pm \sqrt{b^2 - 4ac}}{2a}
$$
```

## 流程图

```mermaid
graph LR
    A[开始] --> B{是否有账号?}
    B -- 是 --> C[登录系统]
    B -- 否 --> D[注册账号]
    D --> C
    C --> E[使用功能]
    E --> F[结束]
```

``````markdown
```mermaid
graph LR
    A[开始] --> B{是否有账号?}
    B -- 是 --> C[登录系统]
    B -- 否 --> D[注册账号]
    D --> C
    C --> E[使用功能]
    E --> F[结束]
```
``````

## 时序图

```mermaid
sequenceDiagram
    participant User as 用户
    participant Server as 服务器
    participant DB as 数据库

    User->>Server: 发起登录请求
    Server->>DB: 查询用户信息
    DB-->>Server: 返回用户数据
    alt 密码正确
        Server-->>User: 登录成功 (Token)
    else 密码错误
        Server-->>User: 登录失败 (401)
    end
```

``````markdown
```mermaid
sequenceDiagram
    participant User as 用户
    participant Server as 服务器
    participant DB as 数据库

    User->>Server: 发起登录请求
    Server->>DB: 查询用户信息
    DB-->>Server: 返回用户数据
    alt 密码正确
        Server-->>User: 登录成功 (Token)
    else 密码错误
        Server-->>User: 登录失败 (401)
    end
```
``````

## 甘特图

```mermaid
gantt
    title Faramita BBS 项目开发进度表
    dateFormat  YYYY-MM-DD
    section 规划阶段
    需求分析      :a1, 2023-10-01, 10d
    概要设计      :after a1, 7d
    section 开发阶段
    后端开发      :2023-10-15, 20d
    前端开发      :2023-10-18, 15d
    section 测试阶段
    功能测试      :2023-11-05, 10d
```

``````markdown
```mermaid
gantt
    title Faramita BBS 项目开发进度表
    dateFormat  YYYY-MM-DD
    section 规划阶段
    需求分析      :a1, 2023-10-01, 10d
    概要设计      :after a1, 7d
    section 开发阶段
    后端开发      :2023-10-15, 20d
    前端开发      :2023-10-18, 15d
    section 测试阶段
    功能测试      :2023-11-05, 10d
```
``````

## 类图

```mermaid
classDiagram
    class Animal {
        +int age
        +String gender
        +isMammal()
        +mate()
    }
    class Dog {
        +String breed
        +bark()
    }
    class Cat {
        +bool isHungry
        +meow()
    }
  
    Animal <|-- Dog : 继承
    Animal <|-- Cat : 继承
```

``````markdown
```mermaid
classDiagram
    class Animal {
        +int age
        +String gender
        +isMammal()
        +mate()
    }
    class Dog {
        +String breed
        +bark()
    }
    class Cat {
        +bool isHungry
        +meow()
    }
  
    Animal <|-- Dog : 继承
    Animal <|-- Cat : 继承
```
``````

## 状态图

```mermaid
stateDiagram-v2
    [*] --> 待支付
    待支付 --> 已支付 : 用户完成付款
    已支付 --> 待发货 : 订单确认
    待发货 --> 已发货 : 物流揽收
    已发货 --> [*] : 用户确认收货
    待支付 --> 已取消 : 支付超时
```

``````markdown
```mermaid
stateDiagram-v2
    [*] --> 待支付
    待支付 --> 已支付 : 用户完成付款
    已支付 --> 待发货 : 订单确认
    待发货 --> 已发货 : 物流揽收
    已发货 --> [*] : 用户确认收货
    待支付 --> 已取消 : 支付超时
```
``````

## 饼图

```mermaid
pie
    title xxxx大学男女性别比例
    "男": 70
    "女": 30
```

``````markdown
```mermaid
pie
    title xx大学男女性别比例
    "男": 70
    "女": 30
```
``````

## 关系图

```mermaid
erDiagram
    USER ||--o{ ORDER : "下单"
    USER {
        string username
        string email
        string password
    }
    ORDER ||--|{ LINE-ITEM : "包含"
    ORDER {
        int orderNumber
        string deliveryAddress
    }
    PRODUCT ||--o{ LINE-ITEM : "被选购"
    PRODUCT {
        string name
        float price
    }
```

``````markdown
```mermaid
erDiagram
    USER ||--o{ ORDER : "下单"
    USER {
        string username
        string email
        string password
    }
    ORDER ||--|{ LINE-ITEM : "包含"
    ORDER {
        int orderNumber
        string deliveryAddress
    }
    PRODUCT ||--o{ LINE-ITEM : "被选购"
    PRODUCT {
        string name
        float price
    }
```
``````

## 旅程图

```mermaid
journey
    title 用户在 Wallpaper Engine 使用 wallpaper 的旅程
    section 探索阶段
      发现 Wallpapaer: 5: 用户
      查看壁纸: 4: 用户
    section 尝试阶段
      下载壁纸: 5: 用户
      遇到渲染问题: 3: 用户, Wallpaper
    section 掌握阶段
      分享壁纸: 5: 用户
      ××√: 6: 用户
```

``````markdown
```mermaid
journey
    title 用户在 Wallpaper Engine 使用 wallpaper 的旅程
    section 探索阶段
      发现 Wallpapaer: 5: 用户
      查看壁纸: 4: 用户
    section 尝试阶段
      下载壁纸: 5: 用户
      遇到渲染问题: 3: 用户, Wallpaper
    section 掌握阶段
      分享壁纸: 5: 用户
      ××√: 6: 用户
```
``````

## UML图

```plantuml
@startuml
class User {
  +String username
  +String email
  +login()
  +logout()
}

class Post {
  +String title
  +String content
  +Date createdAt
  +publish()
  +edit()
}

class Comment {
  +String body
  +Date createdAt
  +post()
  +delete()
}

class Category {
  +String name
  +String description
}

User "1" -- "0..*" Post : 发表
Post "1" -- "0..*" Comment : 包含
Post "0..*" -- "1..*" Category : 分类
User "1" -- "0..*" Comment : 评论
@enduml
```

``````markdown
```plantuml
@startuml
class User {
  +String username
  +String email
  +login()
  +logout()
}

class Post {
  +String title
  +String content
  +Date createdAt
  +publish()
  +edit()
}

class Comment {
  +String body
  +Date createdAt
  +post()
  +delete()
}

class Category {
  +String name
  +String description
}

User "1" -- "0..*" Post : 发表
Post "1" -- "0..*" Comment : 包含
Post "0..*" -- "1..*" Category : 分类
User "1" -- "0..*" Comment : 评论
@enduml
```
``````

## 思维导图

```markmap
# Vrind 项目
## Vditor 编辑器
### Markdown 渲染
#### 基础语法
##### 标题
##### 文本格式
##### 列表与表格
#### 扩展语法
##### Mermaid 图表
##### LaTeX 公式
##### 思维导图
### 编辑模式
#### 所见即所得
#### 即时渲染
#### 分屏预览
### 主题
#### 经典亮色
#### 暗色模式
## 组件封装
### MarkdownEditor
#### 工具栏
#### 快捷键
#### 表格操作
### MarkdownPreview
#### 静态渲染
#### 代码高亮
#### 图片标题
## 演示应用
### 编辑模式
### 预览模式
### 对照模式
```

``````markdown
```markmap
# Vrind 项目
## Vditor 编辑器
### Markdown 渲染
#### 基础语法
#### 扩展语法
### 编辑模式
#### 所见即所得
#### 即时渲染
### 主题
#### 经典亮色
#### 暗色模式
## 组件封装
### MarkdownEditor
### MarkdownPreview
## 演示应用
### 编辑模式
### 预览模式
### 对照模式
```
``````

## 链接与导航

> 暂未引入

### 内部链接

***Wikilink***

[[Faramita BBS]]

```markdown
[[Faramita BBS]]
```

***自定义显示文本***

[[彼岸|Faramita BBS]]

```markdown
[[Faramita BBS|彼岸]]
```

***链接到标题***

[[Faramita BBS#Faramita BBS]]

```markdown
[[Faramita BBS#Faramita BBS]]
```

***链接到当前文档标题***

[[#标题]]

```markdown
[[#标题]]
```

***链接到块***

为段落、列表、引用等块添加块 ID，然后精确链接或嵌入。

这是一个可以被块引用定位的段落。 ^block-example

[#^bock-example]

```markdown
这是一个可以被块引用定位的段落。 ^block-example

[#^bock-example]
```

# 内容嵌入与媒体

> 暂未实现

## 嵌入

嵌入使用 `![[...]]` 语法，与普通链接不同，会在当前位置直接渲染目标内容，且来源于受控云库。

特别地，部分嵌入允许外链导入，例如部分媒体格式，如音频(.mp3)、视频(.mp4)。

***嵌入整篇笔记***

整篇笔记的嵌入可能会展开大量内容，并且存在笔记权限可达问题。当前只保留写法。

```markdown
![[一篇笔记]]
```

***嵌入标题下内容***

```markdown
![[一篇笔记#一个标题]]
```

## 媒体

***嵌入 PDF***

将链接你个人空间的云库。

![[document.pdf]]

```markdown
![[document.pdf]]
```

***嵌入音频和视频***

![[audio.mp3]]

![[video.mp4]]

```markdown
![[audio.mp3]]
![[video.mp4]]
```

# 信息标注

> 暂未实现

Callout (源于 Obsidian)，针对引用块的特殊渲染，语法必须写在引用块的第一行，形式为 `> [!类型]` 。

***基础 Callout***

> [!note]
>
> 这是一个 note 类型的 callout

```markdown
> [!note]
> 这是一个 note 类型的 callout。
```

***自定义标题***

> [!info] 自定义标题
> 标题写在类型标注后面。

```markdown
> [!info] 自定义标题
> 标题写在类型标注后面。
```

***只标题***

> [!tip] 只显示标题

```markdown
> [!tip] 只显示标题
```

***默认折叠***

使用 `-` 时，内容默认收起

> [!question]- 默认折叠
> 这是内容部分，默认折叠。

```markdown
> [!question]- 默认折叠
> 这是内容部分，默认折叠。
```

***可折叠但默认展开***

使用 `+` 时，内容默认展开，但可折叠。

> [!question]+ 默认展开
>
> 这是内容部分，默认展开。

```markdown
> [!question]+ 默认展开
> 这是内容部分，默认展开。
```

***嵌套 Callout***

> [!warning] 外层警告
> 外层内容。
>
>> [!info] 内层信息
>> 内层内容。
>>

```markdown
> [!warning] 外层警告
> 外层内容。
> > [!info] 内层信息
> > 内层内容。
```

***常见的 Callout 类型***

| 类型         | 别名                      | 常见含义       |
| ------------ | ------------------------- | -------------- |
| `note`     | -                         | 笔记、普通说明 |
| `abstract` | `summary`,`tldr`      | 摘要、概览     |
| `info`     | -                         | 信息           |
| `todo`     | -                         | 待办           |
| `tip`      | `hint`,`important`    | 提示、重点     |
| `success`  | `check`,`done`        | 成功、完成     |
| `question` | `help`,`faq`          | 问题、FAQ      |
| `warning`  | `caution`,`attention` | 警告、注意     |
| `failure`  | `fail`,`missing`      | 失败、缺失     |
| `danger`   | `error`                 | 危险、错误     |
| `bug`      | -                         | 缺陷           |
| `example`  | -                         | 示例           |
| `quote`    | `cite`                  | 引用、引文     |

# 元数据与组织

> 暂未实现

## 属性 Properties

Properties 使用 YAML 结构，仅在笔记开头有效，并被检索渲染。

```yaml
---
titles: 样式
tags:
  - Faramita BBS

---
```

## 标签

***行内标签***

#TODO #attention #v0.3.2

```markdown
#TODO #attention #v0.3.2
```

# 文本增强

> 暂未实现

## 注释

注释标注的内容在编辑区可见、且会在公开阅览页数据流传输，但不会在公开阅览页面渲染显示。使用类似 LeTeX 的 `$` 的 `%` 标注。

***行内注释***

第一句话可见，%%第二句话不可见%%，第三句话可见

```markdown
第一句话可见，%%第二句话不可见%%，第三句话可见
```

***块级注释***

%%

这是一段多行注释。

在公开页渲染隐藏。

%%

```markdown
%%
这是一段多行注释。
在公开页渲染隐藏。
%%
```

## 高亮

==高亮文本==

```markdown
==高亮文本==
```