import React, { useState, useRef } from 'react';
import * as XLSX from 'xlsx';
import mammoth from 'mammoth';
import { Upload, FileType, Check, Copy, AlertCircle, Database, Download } from 'lucide-react';

function App() {
  const [dragOver, setDragOver] = useState(false);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [toast, setToast] = useState(null);
  const fileInputRef = useRef(null);

  const handleDragOver = (e) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = () => {
    setDragOver(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      processFile(e.target.files[0]);
    }
  };

  const showToast = (message) => {
    setToast(message);
    setTimeout(() => setToast(null), 3000);
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    showToast('Copied to clipboard!');
  };

  const generateSQL = (tableName, columns) => {
    if (!columns || columns.length === 0) return `-- No columns found for ${tableName}`;
    
    let sql = `CREATE TABLE ${tableName} (\n`;
    const colDefs = columns.map(col => {
      // Very heuristic parsing of columns, assuming generic naming
      const name = col['欄位名稱(英文)'] || col['physical name'] || col['physical_name'] || col['Column Name'] || col['ColumnName'] || col['欄位名稱'] || col['Name'] || col['欄位'] || col[0];
      const type = col['Data Type'] || col['DataType'] || col['型態'] || col['Type'] || col['資料型態'] || col[1] || 'VARCHAR';
      const length = col['Length'] || col['長度'] || col['Size'] || col[2];
      const nullableStr = String(col['Nullable'] || col['Allow Nulls'] || col['Null'] || col['允許空值'] || col['空值'] || '').toUpperCase();
      const isNullable = nullableStr === 'Y' || nullableStr === 'YES' || nullableStr === 'TRUE' || nullableStr === '是' ? '' : ' NOT NULL';
      const isPrimaryKey = (String(col['PK'] || col['Primary Key'] || col['主鍵'] || '').toUpperCase() === 'Y') ? ' PRIMARY KEY' : '';
      const comment = col['欄位名稱(中文)'] || col['logical name'] || col['logical_name'] || col['Comment'] || col['Description'] || col['說明'] || col['備註'];
      
      let typeDef = type;
      if (length && typeDef.indexOf('(') === -1 && !typeDef.match(/date|time|text|lob/i)) {
          typeDef += `(${length})`;
      }

      let def = `    ${name} ${typeDef}${isNullable}${isPrimaryKey}`;
      if (comment) {
         def += ` -- ${comment.replace(/\n}/g, ' ')}`;
      }
      return def;
    });

    sql += colDefs.join(',\n');
    sql += '\n);';
    return sql;
  };

  const processFile = async (file) => {
    setLoading(true);
    setError(null);
    setResults([]);

    try {
      const ext = file.name.split('.').pop().toLowerCase();
      
      if (['xls', 'xlsx'].includes(ext)) {
        await processExcel(file);
      } else if (['doc', 'docx'].includes(ext)) {
        await processWord(file);
      } else {
        throw new Error('Unsupported file format. Please upload Word (.docx) or Excel (.xlsx) files.');
      }
    } catch (err) {
      setError(err.message || 'An error occurred while processing the file.');
    } finally {
      setLoading(false);
      // Reset input
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const processExcel = async (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const data = new Uint8Array(e.target.result);
          const workbook = XLSX.read(data, { type: 'array' });
          const newResults = [];

          workbook.SheetNames.forEach(sheetName => {
            if (sheetName.includes('索引')) return;

            const worksheet = workbook.Sheets[sheetName];
            const rows = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: "" });
            
            const columns = [];
            // Excel custom logic: schema starts from 7th row (index 6).
            for (let i = 6; i < rows.length; i++) {
              const row = rows[i];
              // Stop if the row is completely empty, but tolerate some missing fields if it has A or B
              if (!row || (!row[0] && !row[1] && !row[2])) continue;

              const isNotNull = String(row[6] || '').toUpperCase(); // 7G is NOT NULL
              const allowNull = (isNotNull === 'Y' || isNotNull === 'YES' || isNotNull === 'TRUE' || isNotNull === '是' || isNotNull === 'V') ? 'N' : 'Y';

              columns.push({
                'physical name': row[1], // 7B (English Name)
                'logical name': row[0],  // 7A (Chinese Name)
                'Data Type': row[2],     // 7C (Type)
                'PK': row[5],            // 7F (Primary Key)
                'Nullable': allowNull,   // mapped from 7G (1 means null, so inverse for our generator)
                'Description': row[11]   // 7L (Description)
              });
            }

            const sql = generateSQL(sheetName, columns);
            newResults.push({ name: sheetName, sql });
          });

          setResults(newResults);
          resolve();
        } catch (err) {
          reject(new Error('Failed to parse Excel file. Ensure it is a valid format.'));
        }
      };
      reader.onerror = () => reject(new Error('Failed to read file.'));
      reader.readAsArrayBuffer(file);
    });
  };

  const processWord = async (file) => {
      const arrayBuffer = await file.arrayBuffer();
      try {
        const result = await mammoth.convertToHtml({ arrayBuffer });
        const html = result.value;
        const parser = new DOMParser();
        const doc = parser.parseFromString(html, 'text/html');
        const table = doc.querySelector('table');
        
        if (!table) {
           throw new Error('No table found in the Word document.');
        }

        const rows = Array.from(table.querySelectorAll('tr'));
        if (rows.length < 2) {
           throw new Error('Table does not have enough rows (needs header and data).');
        }

        const headers = Array.from(rows[0].querySelectorAll('th, td')).map(cell => cell.textContent.trim());
        const columns = [];

        for (let i = 1; i < rows.length; i++) {
          const cells = Array.from(rows[i].querySelectorAll('td')).map(cell => cell.textContent.trim());
          const colData = {};
          headers.forEach((header, index) => {
             colData[header || index] = cells[index] || '';
          });
          columns.push(colData);
        }
        
        let tableName = file.name.split('.')[0];
        
        // Sometimes the table title is before the table in a <p> or <h1>
        const prevElement = table.previousElementSibling;
        if (prevElement && prevElement.textContent.trim()) {
           tableName = prevElement.textContent.trim().replace(/[^a-zA-Z0-9_]/g, '_');
        }

        const sql = generateSQL(tableName, columns);
        setResults([{ name: tableName, sql }]);

      } catch (err) {
         throw new Error('Failed to parse Word document. ' + err.message);
      }
  };

  return (
    <div className="container">
      <header className="header">
        <h1>Schema to SQL Converter</h1>
        <p>Transform Word & Excel Table Schemas into precise DDL instantly.</p>
      </header>

      <main>
        <div 
          className={`upload-card ${dragOver ? 'drag-over' : ''}`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
        >
          <Database className="upload-icon" />
          <h2>{loading ? 'Processing...' : 'Upload your Schema File'}</h2>
          <p style={{ color: 'var(--text-muted)', marginTop: '0.5rem' }}>
            Drag and drop a .docx or .xlsx file here, or click to browse.
          </p>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginTop: '0.5rem' }}>
            Word docs: Single schema per file. Excel: One schema per tab.
          </p>
          <input 
            type="file" 
            className="file-input" 
            ref={fileInputRef} 
            onChange={handleFileChange}
            accept=".xlsx,.xls,.docx,.doc"
          />
        </div>

        <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', marginTop: '1.5rem' }}>
          <a href="/my_template.xlsx" download="my_template.xlsx" className="btn" style={{ background: '#0284c7' }}>
            <Download size={18} /> 下載 Excel 空白範例
          </a>
          <a href="/my_template.doc" download="my_template.doc" className="btn" style={{ background: '#0284c7' }}>
            <Download size={18} /> 下載 Word 空白範例
          </a>
        </div>

        {error && (
          <div style={{ marginTop: '1.5rem', padding: '1rem', background: 'rgba(239, 68, 68, 0.1)', border: '1px solid var(--error)', borderRadius: '8px', color: 'var(--error)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <AlertCircle size={20} />
            {error}
          </div>
        )}

        {results.length > 0 && (
          <div className="result-container">
            {results.map((res, index) => (
              <div key={index} className="sql-panel">
                <div className="sql-panel-header">
                  <span className="sql-panel-title">{res.name} Schema</span>
                  <button className="btn" style={{ padding: '0.5rem 1rem', fontSize: '0.9rem' }} onClick={() => copyToClipboard(res.sql)}>
                    <Copy size={16} /> Copy
                  </button>
                </div>
                <pre className="sql-content">{res.sql}</pre>
              </div>
            ))}
          </div>
        )}
      </main>

      {toast && (
        <div className="toast">
          <Check size={18} style={{ display: 'inline', marginRight: '0.5rem', verticalAlign: 'middle' }} />
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;
