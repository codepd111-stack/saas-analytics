from langchain_groq import ChatGroq
from langchain_core.messages import HumanMessage
from dotenv import load_dotenv
import pandas as pd
import os

load_dotenv()

llm = ChatGroq(api_key=os.getenv("GROQ_API_KEY"), model_name="llama-3.3-70b-versatile")

def query(df, question):
    for col in df.columns:
        if 'date' in col.lower() or 'time' in col.lower():
            try:
                df[col] = pd.to_datetime(df[col])
            except:
                pass

    prompt = f"""You are a pandas expert. Dataframe columns and types: {dtypes}
Sample:
{df.head(3).to_string()}

Write ONE pandas expression to answer: "{question}"
Rules:
- Use variable name 'df'
- Date columns are already datetime, do NOT call .split() or string methods on them
- To extract month use .dt.month or .dt.month_name()
- To extract year use .dt.year
- Return only the expression, no explanation, no markdown
- Keep it simple"""

    code = llm.invoke([HumanMessage(content=prompt)]).content
    code = code.replace("```python", "").replace("```", "").strip()

    try:
        result = eval(code, {"df": df, "pd": pd})
        return str(result.to_dict()) if hasattr(result, 'to_dict') else str(result)
    except Exception as e:
        return f"couldn't run that: {e}"