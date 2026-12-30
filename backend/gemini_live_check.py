import asyncio

from app.services.gemini_extractor import GeminiExtractor


async def main():
    print("Initializing Gemini...", flush=True)

    extractor = GeminiExtractor()

    print("Sending request to Gemini...", flush=True)

    result = await extractor.extract(
        content="""
        Tata Electronics is an Indian electronics manufacturing company.
        It is expanding its semiconductor manufacturing capabilities
        in India. The Indian government is encouraging semiconductor
        manufacturing through various initiatives.
        """,
        source_url="https://example.com/semiconductor-report"
    )

    print("\nGEMINI EXTRACTION SUCCESSFUL")
    print(result.model_dump_json(indent=2))


if __name__ == "__main__":
    asyncio.run(main())