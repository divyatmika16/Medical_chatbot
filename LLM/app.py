from flask import Flask, request, jsonify
from flask_cors import CORS
from dotenv import load_dotenv
import os
import logging


from src.helper import download_embeddings
from src.prompt import system_prompt
from langchain_pinecone import PineconeVectorStore
from langchain_ollama import ChatOllama
from langchain.chains import RetrievalQA
from langchain.prompts import ChatPromptTemplate



app = Flask(__name__)
CORS(app)  # Enable CORS for all routes
logging.basicConfig(level=logging.INFO)
app.logger.setLevel(logging.INFO)

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
load_dotenv(os.path.join(BASE_DIR, ".env"))
PINECONE_API_KEY = os.environ.get('PINECONE_API_KEY')

if PINECONE_API_KEY:
    os.environ["PINECONE_API_KEY"] = PINECONE_API_KEY


AI_UNAVAILABLE_MESSAGE = (
    "Local Ollama model is not responding."
)
# Initialize embeddings and Pinecone vector store
embeddings = download_embeddings()
index_name = "medical-chatbot"

docsearch = PineconeVectorStore.from_existing_index(
    index_name=index_name,
    embedding=embeddings
)
retriever = docsearch.as_retriever(search_type="similarity", search_kwargs={"k":6})

chat_model = ChatOllama(
    model="llama3",
    temperature=0.7,
    num_predict=300
)

prompt = ChatPromptTemplate.from_messages(
    [
        ("system", system_prompt),
        ("human", "{question}"),
    ]
)

# Create retrieval-augmented generation chain
rag_chain = RetrievalQA.from_chain_type(
    llm=chat_model,
    chain_type="stuff",
    retriever=retriever,
    chain_type_kwargs={"prompt": prompt},
)

# Health check endpoint
@app.route("/", methods=["GET"])
@app.route("/health", methods=["GET"])
def health_check():
    return jsonify({"status": "healthy", "message": "healthy"}), 200

# Chat endpoint
@app.route("/chat", methods=["POST"])
def chat():
    try:
        data = request.get_json(silent=True) or {}
        if not isinstance(data, dict):
            return jsonify({"error": "Invalid JSON payload"}), 400

        msg = data.get("msg") or data.get("query") or ""
        msg = msg.strip() if isinstance(msg, str) else str(msg).strip()
        if not msg:
            return jsonify({"error": "Missing chat message"}), 400

        app.logger.info("POST /chat received message_length=%s", len(msg))
        print("USER MESSAGE:", msg)
        response = rag_chain.invoke({"query": msg})
        print("USER MESSAGE:", msg)
        answer = response.get("result")
        if not answer:
            app.logger.error("RetrievalQA returned unexpected keys: %s", list(response.keys()))
            return jsonify({"answer": AI_UNAVAILABLE_MESSAGE}), 200

        app.logger.info("POST /chat completed successfully")
        return jsonify({"answer": answer}), 200
    except Exception as e:
        app.logger.exception("OLLAMA CHAT ERROR")

        return jsonify({
           "answer": f"Ollama error: {str(e)}"
        }), 500

    # except (
    #     APIConnectionError,
    #     APIError,
    #     AuthenticationError,
    #     BadRequestError,
    #     InternalServerError,
    #     OpenAIError,
    #     RateLimitError,
    # ) as e:
    #     app.logger.error(
    #         "OPENAI ERROR in /chat type=%s message=%s",
    #         type(e).__name__,
    #         str(e),
    #     )

    #     return jsonify({"answer": AI_UNAVAILABLE_MESSAGE}), 200

    # except Exception as e:
    #     app.logger.exception("CHAT ERROR")

    #     return jsonify({"answer": AI_UNAVAILABLE_MESSAGE}), 200



if __name__ == '__main__':
    app.run(host="0.0.0.0", port=8080, debug=True)
