from abc import ABC, abstractmethod
from app.models import Listing

class ListingProvider(ABC):
    name: str
    @abstractmethod
    async def search(self, query: str, filters: dict) -> list[Listing]:
        raise NotImplementedError
