from pydantic import BaseModel
from typing import Optional

class Listing(BaseModel):
    id: str
    title: str
    price: int
    year: int
    mileage_km: int
    city: str
    source: str
    published_at: str
    url: str
    image: Optional[str] = None
    demo: bool = False
