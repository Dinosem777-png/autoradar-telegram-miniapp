from app.models import Listing
from app.providers.base import ListingProvider

class DemoProvider(ListingProvider):
    name = "Demo"
    async def search(self, query: str, filters: dict) -> list[Listing]:
        samples = [
            Listing(id="demo-1", title=f"{query or 'BMW 530'} • 2016 • 2.0d", price=1350000, year=2016, mileage_km=148000, city="Москва", source="Демо", published_at="2026-12-08T12:30:00+03:00", url="https://example.com/listing/demo-1", demo=True),
            Listing(id="demo-2", title=f"{query or 'BMW 530'} • 2017 • 2.0i", price=1480000, year=2017, mileage_km=121000, city="Казань", source="Демо", published_at="2026-12-07T17:10:00+03:00", url="https://example.com/listing/demo-2", demo=True),
            Listing(id="demo-3", title=f"{query or 'BMW 530'} • 2015 • 3.0d", price=1190000, year=2015, mileage_km=190000, city="Ростов-на-Дону", source="Демо", published_at="2026-12-09T08:15:00+03:00", url="https://example.com/listing/demo-3", demo=True),
        ]
        return [x for x in samples if (filters.get("min_price") is None or x.price >= filters["min_price"]) and (filters.get("max_price") is None or x.price <= filters["max_price"]) and (filters.get("year_from") is None or x.year >= filters["year_from"]) and (filters.get("year_to") is None or x.year <= filters["year_to"])]
