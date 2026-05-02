# DiagnosAI

An AI-powered symptom checker that asks adaptive follow-up questions and returns the top 10 most likely conditions ranked by probability.

**Made by Abdullah Oussan.**

## ⚠️ Disclaimer

This tool is for **informational purposes only**. It is **NOT** a medical diagnosis. It can be wrong. Always consult a qualified healthcare professional.

## Features

- Plain-language symptom description
- 3–7 adaptive AI follow-up questions (text, yes/no, severity scale)
- Top 10 most likely conditions with % probability and blunt explanation
- Email + password accounts
- Personal diagnosis history

## Stack

- React + TypeScript + Vite + Tailwind
- PostgreSQL backend with row-level security
- Edge function calling Google Gemini (`gemini-2.0-flash`)

## Configuration

The backend reads a single secret: `GEMINI_API_KEY` — your Google AI Studio key (free tier works fine). Get one at https://aistudio.google.com/apikey.
