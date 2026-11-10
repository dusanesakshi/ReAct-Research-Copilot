
from app.services.document_services import DocumentService
from app.agent.react_agent import ReactAgent


# Initialize the document service.
document_service = DocumentService()

# Initialize the ReAct agent.
agent = ReactAgent(document_service)

# Ask a question about the indexed documents.
question = "What is prompt injection and what are its defenses?"

print("\nUSER QUESTION:")
print(question)

# Execute the agent.
result = agent.run(question)

print("\n--- FINAL ANSWER ---")
print(result["answer"])

print("\n--- AGENT ACTIVITY LOG ---")

for activity in result["activity_log"]:
    print(activity)
