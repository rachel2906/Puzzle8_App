# 8-Puzzle Search

Ứng dụng web giải bài toán **8-Puzzle** bằng các thuật toán tìm kiếm. Người dùng chọn thuật toán trong một **combobox**, sắp xếp bảng, rồi xem:

- lời giải từng bước, kèm **tổng chi phí g**,
- quá trình duyệt **Node · Frontier · Explored**,
- bảng so sánh giữa các thuật toán.

Hiện có 4 thuật toán:

| Thuật toán | Frontier | Nguồn |
|---|---|---|
| **BFS** – Breadth-First Search | Hàng đợi FIFO | Lab 1 · `24110091_BTTL_BFS_Buoi5.ipynb` |
| **DFS** – Depth-First Search | Ngăn xếp LIFO | Lab 2 · `24110091_HuynhVuMinhHien_BTTL_Vacuum.ipynb` |
| **UCS** – Uniform-Cost Search | Hàng đợi ưu tiên theo `path_cost` | Lab 3 · `24110091_HuynhVuMinhHien_BTTL_UCS_8Puzzle.ipynb` |
| **DLS** – Depth-Limited Search | Call stack của đệ quy, có giới hạn độ sâu `limit` | Lab 4 · `24110091_HuynhVuMinhHien_BTTL_DLS_8Puzzle.ipynb` |

Danh sách thuật toán được quản lý ở backend. Muốn thêm thuật toán mới cho bài sau, chỉ cần viết 1 file và đăng ký vào danh sách (xem mục 6). Combobox, tab Lời giải, Visualizer và So sánh sẽ tự nhận thuật toán mới.

Sinh viên: **Huỳnh Vũ Minh Hiền – 24110091**

---

## 1. Bài toán 8-Puzzle

- **Trạng thái:** 9 số đọc theo hàng, **số 0 là ô trống**. Ví dụ `2 8 3 / 1 6 4 / 7 0 5`.
- **Hành động:** hướng đi của **ô trống**, theo thứ tự `Up (−3)`, `Down (+3)`, `Left (−1)`, `Right (+1)`.
- **Chi phí (theo quy định của cô):** `Up/Down = 1`, `Left/Right = 2` (hàm `chi_phi` trong `puzzle/model.py`). BFS và DFS không dùng chi phí để chọn node, nhưng app vẫn hiển thị tổng chi phí của lời giải để so sánh.
- **Khả năng giải:** hai trạng thái chuyển được cho nhau **khi và chỉ khi** số nghịch thế (không tính ô trống) của chúng **cùng tính chẵn lẻ**. Nếu không giải được, ứng dụng báo lỗi và **không chạy** thuật toán.

## 2. Bốn thuật toán

| | BFS | DFS | UCS |
|---|---|---|---|
| Frontier | `deque` – `append()` / `popleft()` (FIFO) | `list` – `append()` / `pop()` (LIFO) | `heapq` – `ENQUEUE` / `DEQUEUE` node có `path_cost` nhỏ nhất |
| Kiểm tra Goal | Khi **sinh** node con (Lab 1) | Khi **lấy** node ra (Lab 2) | Khi **lấy** node ra (DEQUEUE), trước `explored.add` |
| Kết quả | Luôn **ít bước nhất** | Không đảm bảo ngắn nhất, thường rất dài | Luôn **chi phí thấp nhất** |

**UCS theo mã giả của cô** (`algorithms/ucs.py`):
1. `ENQUEUE(frontier, node gốc)` với `PATH_COST = 0`.
2. Lặp: `node = DEQUEUE(frontier)`. Nếu là Goal thì trả lời giải.
3. `explored.add(node.state)`, sinh từng con `child` với `PATH_COST = node.PATH_COST + chi_phi`.
4. Nếu `child` chưa có trong `explored` và `frontier` → `ENQUEUE`.
5. Nếu `child` đang ở `frontier` với `PATH_COST` cao hơn → `REPLACE`.

Hàng đợi ưu tiên nằm ở `algorithms/frontier.py` (`Hang_doi_uu_tien`, `ENQUEUE`, `DEQUEUE`, `IN_FRONTIER`, `COST_IN_FRONTIER`, `REPLACE`). Khi hai node bằng chi phí, node vào trước được lấy trước, giống notebook.

BFS và DFS dùng chung các phần sau:
- `Node`, `Problem`, `children_node`, `solution`, `solution_path`.
- Các hàm Frontier `Hang_doi`, `Ngan_xep`, `Cuoi_hang_doi`, `Dau_hang_doi`, `Cuoi_ngan_xep`, giữ tên như notebook.
- Tập `discovered` (= Explored ∪ Frontier) để không đưa một trạng thái vào Frontier hai lần. Cách này cho kết quả giống hệt phép kiểm tra `not in explored and not in frontier` của notebook, nhưng nhanh hơn nhiều.

Kết quả đã được đối chiếu trực tiếp với code trong notebook:
- **BFS:** trùng actions và đường đi với notebook Lab 1 trên 24 ca.
- **DFS:** trùng actions và số node lấy ra với logic DFS của notebook Lab 2 trên các ca thử.
- **UCS:** trùng actions, tổng chi phí và số node lấy ra với notebook Lab 3 trên 29 ca.

| Initial → Goal | BFS | DFS | UCS |
|---|---|---|---|
| `1 2 3 / 4 0 6 / 7 5 8` → `1 2 3 / 4 5 6 / 7 8 0` (bài Lab 1) | 2 bước: `Down, Right` | 49.284 bước | 2 bước, chi phí 3, mở rộng 8 node |
| `2 8 3 / 1 6 4 / 7 0 5` → `1 2 3 / 8 0 4 / 7 6 5` (mặc định) | 5 bước | 3.437 bước | 5 bước, chi phí 7, mở rộng 35 node |

**Vì sao DFS rất dài?** DFS không giới hạn độ sâu. Trên không gian 181.440 trạng thái, DFS đi sâu theo một nhánh qua hàng chục nghìn trạng thái rồi mới gặp Goal. Đây là hành vi đúng của DFS.

**Trạng thái mặc định.** Cặp `2 8 3 / 1 6 4 / 7 0 5` → `1 2 3 / 4 5 6 / 7 8 0` **không giải được** (số nghịch thế 11 và 0). Vì vậy mặc định dùng Goal `1 2 3 / 8 0 4 / 7 6 5`. Các cặp khác có trong mục *Mẫu có sẵn*.

### DLS – Depth-Limited Search (Lab 4)

DLS giữ đúng cấu trúc của notebook `24110091_HuynhVuMinhHien_BTTL_DLS_8Puzzle.ipynb` (`algorithms/dls.py`):

1. `DLS(problem, limit)` tạo node gốc rồi gọi `Recursive_DLS(node gốc, problem, limit)`.
2. Nếu node là Goal thì trả về node. Nếu `limit == 0` thì trả về `cutoff`.
3. Ngược lại, duyệt từng action theo thứ tự `Up → Down → Left → Right`, gọi đệ quy với `limit - 1`.
4. Nếu có con trả về `cutoff` và không con nào tìm thấy Goal thì trả về `cutoff`, nếu không thì `failure`.

Khác với BFS/DFS/UCS ở trên, DLS **không có tập Explored** (đúng như notebook), nên một trạng thái có thể được duyệt lại ở nhánh khác. Hệ quả:

- Kết quả của DLS có 3 dạng: **tìm thấy Goal**, **cutoff** (hết `limit` mà chưa thấy Goal) hoặc **failure**. Trên 8-Puzzle, `failure` không xảy ra vì không có nhánh cụt.
- Lời giải có độ dài **không vượt `limit`** nhưng **không đảm bảo ngắn nhất**. Ví dụ với cặp mặc định (BFS cần 5 bước): `limit = 5` cho 5 bước, `limit = 8` cho 7 bước, `limit = 10` cho 9 bước.
- Số node tăng rất nhanh theo `limit`. Để server không bị treo, app dừng sau **1.000.000 lần gọi đệ quy** (`DLS_NODE_BUDGET` trong `config.py`) và báo lỗi `budget_exceeded`. `limit` được nhận từ 0 đến 50 (`DLS_MIN_LIMIT`, `DLS_MAX_LIMIT`).
- Frontier của DLS chính là **call stack** của đệ quy (đường đi từ node gốc tới node đang xét). Visualizer vẽ call stack theo chiều dọc; "Explored" đổi thành **Đã duyệt** (thứ tự gọi đệ quy).
- Cách đếm trong app: *Node mở rộng* = số node đã sinh con; *Trạng thái khám phá* = số node đã sinh ra (= số lần gọi đệ quy, vì không có tập `discovered`); *Frontier lớn nhất* = độ sâu lớn nhất của call stack.

Kết quả đã được đối chiếu với đoạn `Recursive_DLS` trong notebook trên 14 ca (nhiều giá trị `limit` khác nhau): trùng loại kết quả, chuỗi action và số lần gọi đệ quy.

## 3. Cấu trúc thư mục

```text
Puzzle8_App/
├── main.py
├── README.md
├── backend/
│   ├── app.py
│   ├── config.py
│   ├── routes.py
│   ├── responses.py
│   ├── solver.py
│   ├── cli.py
│   ├── requirements.txt
│   ├── puzzle/
│   │   ├── __init__.py
│   │   ├── model.py
│   │   └── validation.py
│   └── algorithms/
│       ├── __init__.py
│       ├── frontier.py
│       ├── common.py
│       ├── bfs.py
│       ├── dfs.py
│       ├── ucs.py
│       └── dls.py
├── frontend/
│   ├── index.html
│   ├── manifest.json
│   ├── service-worker.js
│   ├── images/
│   ├── css/
│   │   ├── base.css
│   │   ├── layout.css
│   │   ├── puzzle.css
│   │   ├── board.css
│   │   ├── solution.css
│   │   ├── visualizer.css
│   │   ├── algo.css
│   │   ├── compare.css
│   │   └── responsive.css
│   └── js/
│       ├── main.js
│       ├── api.js
│       ├── state.js
│       ├── utils.js
│       ├── tabs.js
│       ├── board.js
│       ├── algo-select.js
│       ├── actions.js
│       ├── puzzle.js
│       ├── playback.js
│       ├── visualizer.js
│       └── compare.js
└── original_labs/
    ├── Lab1_BFS_8Puzzle/
    ├── Lab2_BFS_DFS_Vacuum/
    ├── Lab3_UCS/
    └── Lab4_DLS/
```

### Backend

| File | Nhiệm vụ |
|---|---|
| `app.py` | Tạo Flask app, phục vụ thư mục `frontend/`, xử lý lỗi (luôn trả JSON cho `/api`, không lộ traceback), khởi động server và in địa chỉ truy cập. |
| `config.py` | Cấu hình: host, port, đường dẫn `frontend/`, giới hạn trace, giới hạn và ngân sách node của DLS. |
| `routes.py` | Các API `/api/config`, `/api/health`, `/api/solve`, `/api/compare`. |
| `responses.py` | Tạo JSON trả về với cấu trúc thống nhất và thông báo lỗi. |
| `solver.py` | Kiểm tra input và khả năng giải, rồi gọi thuật toán được chọn trong danh sách. |
| `cli.py` | Chạy ở terminal giống notebook: nhập trạng thái đầu và đích, in kết quả của mọi thuật toán. |
| `puzzle/model.py` | Mô hình 8-Puzzle: `Node` (có `path_cost`), `Problem` (có `step_cost`), `MOVES`, `hanhdong`, `result`, `chi_phi`, `in_state`, trạng thái mặc định. |
| `puzzle/validation.py` | `parse_state` (đủ 9 số, không trùng, trong khoảng 0–8), `parse_depth_limit` (limit của DLS), `inversion_count`, `is_solvable`. |
| `algorithms/__init__.py` | **Danh sách thuật toán (registry)**. Combobox lấy dữ liệu từ đây. |
| `algorithms/frontier.py` | Queue/Stack: `Hang_doi`, `Ngan_xep`, `Cuoi_hang_doi`, `Dau_hang_doi`, `Cuoi_ngan_xep`, `hang_doi_rong`. Priority queue: `Hang_doi_uu_tien`, `ENQUEUE`, `DEQUEUE`, `IN_FRONTIER`, `COST_IN_FRONTIER`, `REPLACE`. |
| `algorithms/common.py` | `children_node`, `solution`, `solution_path`, `Tracer` (ghi quá trình duyệt cho Visualizer), `build_result`. |
| `algorithms/bfs.py` | Thuật toán **BFS**. |
| `algorithms/dfs.py` | Thuật toán **DFS**. |
| `algorithms/ucs.py` | Thuật toán **UCS** theo mã giả của cô, dùng hàng đợi ưu tiên. |
| `algorithms/dls.py` | Thuật toán **DLS** đệ quy theo notebook Lab 4, có ghi trace (call stack) cho Visualizer. |

### Frontend

| File | Nhiệm vụ |
|---|---|
| `index.html` | Giao diện 4 tab: Puzzle, Lời giải, Visualizer, So sánh. |
| `css/base.css` | Màu nền, font, nút bấm, icon, toast. |
| `css/layout.css` | Header, thanh tab, card, bố cục chung. |
| `css/puzzle.css` | Tab Puzzle. |
| `css/board.css` | Bảng 3×3 có animation trượt ô, bảng nhỏ. |
| `css/solution.css` | Tab Lời giải. |
| `css/visualizer.css` | Tab Visualizer. |
| `css/algo.css` | Combobox, màu riêng theo từng thuật toán, Queue và Stack. |
| `css/compare.css` | Tab So sánh và biểu đồ. |
| `css/responsive.css` | Bố cục cho máy tính bảng và máy tính. |
| `js/main.js` | Khởi động: tải danh sách thuật toán từ backend rồi khởi tạo các phần. |
| `js/api.js` | Gọi API bằng `fetch`. |
| `js/state.js` | Trạng thái chung của app, màu theo thuật toán, sự kiện giữa các phần. |
| `js/utils.js` | Hàm tiện ích: tạo phần tử, bảng nhỏ, thông báo, định dạng số. |
| `js/tabs.js` | Chuyển tab. |
| `js/board.js` | Lớp `Board`: bảng 3×3 có animation. |
| `js/algo-select.js` | **Combobox thuật toán**, đồng bộ giữa các tab. |
| `js/actions.js` | Chạy một thuật toán hoặc so sánh tất cả. |
| `js/puzzle.js` | Tab Puzzle: trượt ô, nhập Initial/Goal từ bàn phím, ô **giới hạn độ sâu** cho DLS, nút Giải / So sánh / Reset, mẫu có sẵn. |
| `js/playback.js` | Tab Lời giải: phát từng bước, thanh trượt cho lời giải dài. |
| `js/visualizer.js` | Tab Visualizer: Node, Frontier (Queue/Stack/Priority Queue kèm g, Call stack của DLS), Explored. |
| `js/compare.js` | Tab So sánh: thẻ kết quả, biểu đồ, nhận xét. |
| `manifest.json`, `service-worker.js`, `images/` | PWA để cài app lên màn hình chính. |

## 4. Cách chạy

Yêu cầu: máy đã cài Python 3.9 trở lên.

### Cách nhanh nhất: bấm vào `main.py`

Mở thư mục `Puzzle8_App` và **bấm đúp vào `main.py`**. Trên Windows, nếu máy hỏi mở bằng chương trình nào, hãy chọn Python. Hoặc chạy lệnh:

```bash
python main.py
```

`main.py` sẽ tự làm các việc sau:
1. Kiểm tra thư viện. Nếu thiếu Flask thì tự cài từ `backend/requirements.txt` (chỉ lần đầu, cần Internet).
2. Tìm cổng trống, bắt đầu từ 5000. Nếu 5000 đang bận thì dùng 5001, 5002, …
3. Chạy server.
4. **Tự mở trình duyệt** vào ứng dụng.

Cửa sổ terminal hiện:

```
  8-Puzzle Search
  - Trên máy này:               http://127.0.0.1:5000
  - Từ điện thoại (cùng Wi-Fi): http://192.168.x.x:5000
```

- Giữ cửa sổ này mở trong lúc dùng app. Đóng cửa sổ hoặc nhấn `Ctrl+C` để dừng.
- **Điện thoại:** kết nối cùng Wi-Fi với máy tính, rồi mở địa chỉ `192.168.x.x` mà cửa sổ in ra. Trên Windows, nếu không vào được, hãy cho phép Python qua Windows Defender Firewall (mạng Private).

### Cách thủ công

```bash
cd Puzzle8_App
pip install -r backend/requirements.txt
python backend/app.py
```

Sau đó mở `http://127.0.0.1:5000`.

Các lệnh khác:

| Việc | Lệnh |
|---|---|
| Chạy ở terminal giống notebook | `python backend/cli.py` |
| Đổi cổng | `PORT=8000 python backend/app.py` (PowerShell: `$env:PORT=8000; python backend/app.py`) |
| Bật debug khi sửa code | `FLASK_DEBUG=1 python backend/app.py` |

Nếu đã cài `waitress`, app dùng waitress làm server. Nếu chưa, app dùng server có sẵn của Flask. Chế độ debug luôn tắt, trừ khi bật bằng `FLASK_DEBUG=1`.

## 5. Cách sử dụng

1. **Tab Puzzle**
   - Chạm ô số **cạnh ô trống** để trượt, hoặc dùng phím mũi tên.
   - **Nhập từ bàn phím:** gõ Initial và Goal vào 2 ô, mỗi ô 9 số từ 0 đến 8, mỗi số một lần, 0 là ô trống. Có thể gõ `2 8 3 1 6 4 7 0 5`, `2,8,3,1,6,4,7,0,5` hoặc `283164705`, rồi nhấn **Enter** hoặc **Áp dụng**. Nếu nhập sai (thiếu số, trùng số, số ngoài 0–8, có chữ), ô sẽ đỏ lên kèm thông báo lỗi cụ thể. Hai ô này cũng tự cập nhật khi bảng thay đổi.
   - Chọn thuật toán trong combobox **Thuật toán**, rồi nhấn **Giải bằng …**.
   - Khi chọn **DLS**, nhập **Giới hạn độ sâu (limit)** ở ô bên dưới combobox. Đổi `limit` sẽ xóa kết quả DLS cũ. Nếu `limit` quá nhỏ, app báo **cutoff**.
   - **So sánh 4 thuật toán** chạy BFS, DFS, UCS và DLS (DLS dùng `limit` đang nhập) trên cùng dữ liệu. Khi thêm thuật toán mới, số trên nút sẽ tự tăng.
   - **Reset** đưa bảng về trạng thái mặc định. Ngoài ra có thể chọn **Mẫu có sẵn**.
2. **Tab Lời giải**
   - Phát lời giải từng bước bằng các nút Previous / Next / Play / Pause / Restart / tới Goal, tốc độ từ 0.5× đến 50×.
   - Lời giải dài dùng thanh trượt.
   - Hiển thị **Tổng chi phí (g)** và chi phí tích lũy ở từng bước.
   - Có combobox để đổi qua lại giữa lời giải của các thuật toán.
3. **Tab Visualizer**
   - Xem từng lần lấy node ra: Node đang xét và các node con, Frontier (Queue nằm ngang, Stack nằm dọc, Priority Queue xếp theo g), Explored.
   - Với DLS, lời dẫn ghi rõ `CALL`, `CUTOFF`, `GOAL`, limit còn lại ở từng node, và call stack hiển thị đường đi hiện tại.
   - Với UCS, lời dẫn ghi rõ `DEQUEUE`, `ENQUEUE`, `REPLACE` và chi phí g của từng node.
   - Dữ liệu lấy từ trace thật của backend. Trace lưu tối đa 300 lần lấy node ra, và luôn giữ lần tìm thấy Goal.
4. **Tab So sánh**
   - Số bước, tổng chi phí g, chuỗi action, đường đi, số node mở rộng, số trạng thái khám phá, Frontier lớn nhất, thời gian chạy.
   - Biểu đồ thang logarit và nhận xét tự động (ít bước nhất, chi phí rẻ nhất).

## 6. Thêm thuật toán mới vào combobox

UCS đã được thêm theo đúng cách dưới đây. Ví dụ thêm thuật toán `ABC` cho bài sau:

**Bước 1.** Tạo file `backend/algorithms/abc.py`. Có thể sao chép `ucs.py` hoặc `bfs.py` rồi sửa phần thuật toán. Hàm phải có dạng:

```python
def ABC(problem, include_trace=False, trace_limit=300):
    ...
    return build_result(tracer, goal_node, expanded, discovered, max_frontier)
```

**Bước 2.** Đăng ký trong `backend/algorithms/__init__.py`:

```python
from .abc import ABC

ALGORITHMS = {
    "BFS": {...},
    "DFS": {...},
    "UCS": {...},
    "ABC": {
        "id": "ABC",
        "name": "Tên đầy đủ",
        "short": "ABC",
        "frontier": "priority",
        "goal_test": "pop",
        "optimal": True,
        "description": "Mô tả ngắn về thuật toán.",
        "lab": "Lab 4 · tên_notebook.ipynb",
        "run": ABC,
    },
}
```

**Bước 3.** Chạy lại `python backend/app.py`. Thuật toán mới sẽ tự xuất hiện trong combobox, tab Lời giải, Visualizer và So sánh, với màu riêng. Không cần sửa frontend.

Ý nghĩa một số trường:
- `frontier`: `"queue"` để Visualizer vẽ Frontier nằm ngang, `"stack"` để vẽ nằm dọc, `"priority"` để vẽ hàng đợi ưu tiên kèm chi phí g, `"recursion"` để vẽ call stack đệ quy (dùng cho DLS).
- `params`: danh sách tham số riêng của thuật toán. DLS khai báo `["depth_limit"]`; frontend dựa vào đây để làm mờ/sáng ô nhập limit, và `solver.py` chỉ truyền `depth_limit` cho thuật toán có khai báo.
- `goal_test`: `"generate"` (kiểm tra Goal khi sinh node con), `"pop"` (kiểm tra Goal khi lấy node ra) hoặc `"visit"` (kiểm tra Goal ngay khi gọi đệ quy vào node). Trường này chỉ dùng để hiển thị mô tả.

## 7. API

| Method | Đường dẫn | Mô tả |
|---|---|---|
| GET | `/api/config` | Danh sách thuật toán và trạng thái mặc định |
| GET | `/api/health` | Kiểm tra backend |
| POST | `/api/solve` | Body gồm `algorithm`, `initial_state`, `goal_state`, `include_trace`, `trace_limit`, `depth_limit` (chỉ DLS dùng, mặc định 10) |
| POST | `/api/compare` | Body gồm `initial_state`, `goal_state`, `depth_limit` (cho DLS). Chạy mọi thuật toán, mỗi thuật toán một lần độc lập |

Kết quả của `/api/solve` gồm:
- `success`, `message`, `error`, `algorithm`,
- `actions`, `path`, `total_steps`, `total_cost`, `path_costs` (chi phí g tại từng trạng thái trên đường đi),
- `expanded_nodes`, `explored_count`, `discovered_nodes`, `max_frontier_size`, `execution_time_ms`,
- `trace`, `trace_truncated`, `initial_state`, `goal_state`,
- với DLS: `depth_limit` và `outcome` (`goal`, `cutoff`, `failure` hoặc `budget`).

Mã lỗi:

| Mã lỗi | HTTP | Ý nghĩa |
|---|---|---|
| `invalid_request` | 400 | Thiếu trường hoặc JSON sai |
| `invalid_state` | 400 | Trạng thái sai (thiếu số, trùng số, ngoài 0–8, sai kiểu) hoặc `depth_limit` không phải số nguyên trong khoảng cho phép |
| `invalid_algorithm` | 400 | Thuật toán không có trong danh sách |
| `unsolvable` | 422 | Không giải được (khác tính chẵn lẻ) |
| `cutoff` | 422 | DLS hết giới hạn độ sâu mà chưa thấy Goal |
| `budget_exceeded` | 422 | DLS vượt 1.000.000 lần gọi đệ quy nên bị dừng |
| `server_error` | 500 | Lỗi không mong muốn |

## 8. Triển khai và cài như ứng dụng

- **Render / Railway:**
  - Build command: `pip install -r backend/requirements.txt`
  - Start command: `cd backend && waitress-serve --listen=0.0.0.0:$PORT app:app`
- **Thử nhanh qua Internet:** `cloudflared tunnel --url http://localhost:5000` hoặc `ngrok http 5000`.
- **Cài lên màn hình chính (PWA)** cần HTTPS hoặc `localhost`:
  - Android Chrome: menu ⋮ → *Cài đặt ứng dụng*.
  - iPhone Safari: Chia sẻ → *Thêm vào MH chính*.

  Chức năng giải luôn cần backend đang chạy.

## 9. File gốc

Thư mục `original_labs/` chứa notebook và báo cáo Word gốc của Lab 1, Lab 2 và Lab 3 (UCS 8-Puzzle), cùng hai notebook DLS của Lab 4 (8-Puzzle và Vacuum). Các file này **không bị chỉnh sửa**.
