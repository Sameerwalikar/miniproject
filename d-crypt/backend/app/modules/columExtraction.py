import pandas as pd
import io

def get_read_csv(file_content: bytes, filename: str):
    if filename.endswith('.csv'):
        df = pd.read_csv(io.BytesIO(file_content), nrows=0)
    elif filename.endswith('.xlsx'):
        df = pd.read_excel(io.BytesIO(file_content), nrows=0)
    else:
        return []
        
    return df.columns.tolist()