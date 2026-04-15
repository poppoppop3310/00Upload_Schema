from docx import Document
from openpyxl import Workbook
import os

os.makedirs('public', exist_ok=True)

# --- Excel ---
wb = Workbook()
ws = wb.active
ws.title = "SampleTable"

# set headers at row 7
ws.cell(row=7, column=1, value="中文名稱")
ws.cell(row=7, column=2, value="英文欄位名稱")
ws.cell(row=7, column=3, value="欄位類型")
ws.cell(row=7, column=6, value="PK")
ws.cell(row=7, column=7, value="NOT NULL")
ws.cell(row=7, column=12, value="說明文字")

ws.cell(row=8, column=1, value="使用者流水號")
ws.cell(row=8, column=2, value="user_id")
ws.cell(row=8, column=3, value="INT")
ws.cell(row=8, column=6, value="Y")
ws.cell(row=8, column=7, value="Y")
ws.cell(row=8, column=12, value="系統自動產生")

ws.cell(row=9, column=1, value="帳號")
ws.cell(row=9, column=2, value="account")
ws.cell(row=9, column=3, value="VARCHAR(50)")
ws.cell(row=9, column=6, value="")
ws.cell(row=9, column=7, value="Y")
ws.cell(row=9, column=12, value="登入用")

wb.save('public/sample_schema.xlsx')

# --- Word ---
doc = Document()
doc.add_heading('SampleUsers', level=1)

table = doc.add_table(rows=3, cols=6)
table.style = 'Table Grid'

hdr_cells = table.rows[0].cells
hdr_cells[0].text = '欄位名稱(英文)'
hdr_cells[1].text = '欄位名稱(中文)'
hdr_cells[2].text = 'Data Type'
hdr_cells[3].text = 'PK'
hdr_cells[4].text = 'Nullable'
hdr_cells[5].text = 'Comment'

row1 = table.rows[1].cells
row1[0].text = 'id'
row1[1].text = '編號'
row1[2].text = 'INT'
row1[3].text = 'Y'
row1[4].text = '否'
row1[5].text = '主鍵'

row2 = table.rows[2].cells
row2[0].text = 'email'
row2[1].text = '電子郵件'
row2[2].text = 'VARCHAR(255)'
row2[3].text = ''
row2[4].text = '否'
row2[5].text = '聯絡信箱'

doc.save('public/sample_schema.docx')
