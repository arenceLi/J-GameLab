# Jeffrey的游戏博物馆

本地展厅：读取项目根目录 `games/` 里的作品，用卡片展示每件游戏的最新可玩版本。不另建数据库，新游戏文件夹出现后，刷新页面就会多一张卡片。怎么创作、怎么打开博物馆，见项目根目录 `README.md`。

## 启动

在项目根目录执行：

```powershell
powershell -File my-lib/start.ps1
```

或双击 `my-lib/start.bat`。

浏览器打开：http://127.0.0.1:8765

本机已有 Python、FastAPI 和 uvicorn 时可直接运行。页面使用本地 Vue 文件，不需要再装 Node 工程。

卡片画面读取各游戏当前版本目录里的 `screenshot.png`。试玩验收后，截图应保存在例如 `games/G-20261223-135838/v03/screenshot.png`。

可选：服务启动后运行下面命令，给还没有截图的最新版本补一张试玩画面。

```powershell
python my-lib/backend/tools/capture_covers.py
```

截图写入对应游戏的版本文件夹，不另存到 `my-lib/data/covers/`。

## 页面能做什么

- 卡片展示游戏名称、时间、截图、简单说明。简介最多两行，多出的文字用省略号收起
- 点卡片会翻面。背面有具体介绍，以及各个版本的试玩入口
- 点「开始玩」弹出大窗口，默认试玩版本号最大、且带 `index.html` 的一版
- 点「看创作记录」查看该作品的 `memory.md`
- 卡片右上角的小圆点可以打开管理，编辑展厅里显示的名称
- 删除要先确认，再输入家长口令。口令正确后会删除 `games/` 里对应的原始文件夹

## 目录

```
my-lib/
  backend/app/           FastAPI 应用
    core/modules.py      模块登记处
    modules/museum/      展厅列表与封面
    modules/memory/      创作记录
    modules/play/        试玩静态文件
    modules/manage/      改名与删除
  frontend/              Vue 页面
  data/names.json        展厅里改过的显示名称
```

## 怎样加新功能

后续功能按模块加，不要把所有接口写进同一个文件。

1. 在 `backend/app/modules/` 新建目录，提供 `router.py` 和 `register()`。
2. 在 `backend/app/main.py` 的 `load_modules([...])` 里登记。
3. 如需新页面或新按钮，在 `frontend/js/modules/` 注册前端模块，再在页面里接上入口。

后端只读取本地 `games/`，并用路径检查防止跳出作品目录。
