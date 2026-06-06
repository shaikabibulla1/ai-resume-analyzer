from flask import Flask, request, jsonify
import fitz  # PyMuPDF
from sentence_transformers import SentenceTransformer, util

app = Flask(__name__)

print("Loading AI model...")
model = SentenceTransformer("all-MiniLM-L6-v2")
print("AI model loaded successfully!")

# ---------------------------
# HOME ROUTE
# ---------------------------
@app.route("/")
def home():
    return "AI Resume Analyzer Service Running 🚀"

# ---------------------------
# PDF TEXT EXTRACTION
# ---------------------------
def extract_text(file_path):
    text = ""

    try:
        doc = fitz.open(file_path)

        for page in doc:
            text += page.get_text()

        doc.close()

    except Exception as e:
        print("PDF Error:", e)

    return text

# ---------------------------
# ANALYZE ROUTE
# ---------------------------
@app.route("/analyze", methods=["POST"])
def analyze():
    try:
        data = request.json

        file_path = data.get("filePath")
        job_desc = data.get("jobDesc", "")

        if not file_path:
            return jsonify({
                "error": "filePath missing"
            }), 400

        # Extract Resume Text
        resume_text = extract_text(file_path)

        if len(resume_text.strip()) == 0:
            return jsonify({
                "score": 0,
                "matchedSkills": [],
                "missingSkills": [],
                "suggestions": [
                    "Could not read resume content"
                ]
            })

        # NLP Similarity
        resume_embedding = model.encode(
            resume_text,
            convert_to_tensor=True
        )

        job_embedding = model.encode(
            job_desc,
            convert_to_tensor=True
        )

        similarity = util.pytorch_cos_sim(
            resume_embedding,
            job_embedding
        )

        score = int(similarity.item() * 100)

        # Keep score between 0 and 100
        score = max(0, min(score, 100))

        # ---------------------------
        # SKILL MATCHING
        # ---------------------------
        skills = [
            "python",
            "java",
            "sql",
            "react",
            "node",
            "mongodb",
            "express",
            "javascript",
            "html",
            "css",
            "flask",
            "django",
            "machine learning",
            "ai",
            "git",
            "docker",
            "aws"
        ]

        resume_lower = resume_text.lower()
        job_lower = job_desc.lower()

        matched_skills = []
        missing_skills = []

        for skill in skills:
            if skill in job_lower:
                if skill in resume_lower:
                    matched_skills.append(skill)
                else:
                    missing_skills.append(skill)

        # ---------------------------
        # SMART SUGGESTIONS
        # ---------------------------
        suggestions = []

        suggestion_map = {
            "react":
                "Add a React project with state management and API integration",

            "node":
                "Build a Node.js backend using Express and JWT authentication",

            "mongodb":
                "Create a MongoDB CRUD application and deploy it",

            "python":
                "Add a Python automation or API project",

            "sql":
                "Show database design, joins, and optimization experience",

            "machine learning":
                "Include a machine learning project with model evaluation",

            "ai":
                "Add an NLP, chatbot, or recommendation system project",

            "git":
                "Show Git and GitHub collaboration experience",

            "docker":
                "Containerize one of your projects using Docker",

            "aws":
                "Deploy a project using AWS or cloud services"
        }

        for skill in missing_skills:
            if skill in suggestion_map:
                suggestions.append(
                    suggestion_map[skill]
                )

        if score < 50:
            suggestions.append(
                "Resume needs improvement. Add projects and measurable achievements."
            )

        elif score < 75:
            suggestions.append(
                "Add more technologies and projects matching the job description."
            )

        else:
            suggestions.append(
                "Strong match. Improve formatting and project descriptions."
            )

        # ---------------------------
        # RESPONSE
        # ---------------------------
        return jsonify({
            "score": score,
            "matchedSkills": matched_skills,
            "missingSkills": missing_skills,
            "suggestions": suggestions
        })

    except Exception as e:
        print("Analyze Error:", e)

        return jsonify({
            "error": str(e)
        }), 500


# ---------------------------
# START SERVER
# ---------------------------
if __name__ == "__main__":
    app.run(
        host="127.0.0.1",
        port=5001,
        debug=True
    )