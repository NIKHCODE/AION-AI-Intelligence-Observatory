
import re


class EntityResolver:
    """
    Conservatively resolves entity names into canonical identities.

    Company legal suffixes are normalized, but entity types remain
    part of the identity to prevent cross-type merges.
    """

    COMPANY_SUFFIXES = [
        ("private", "limited"),
        ("pvt", "ltd"),
        ("pvt", "limited"),
        ("private", "ltd"),
        ("limited",),
        ("ltd",),
        ("incorporated",),
        ("inc",),
        ("corporation",),
        ("corp",),
        ("llc",),
        ("plc",),
    ]

    def __init__(self):
        self._aliases: dict[str, set[str]] = {}
        self._display_names: dict[str, str] = {}
        self._entity_types: dict[str, str] = {}

    @staticmethod
    def _tokens(name: str) -> list[str]:
        """Convert a name into normalized alphanumeric tokens."""
        return re.findall(r"[a-z0-9]+", name.casefold())

    @classmethod
    def normalize_name(
        cls,
        name: str,
        entity_type: str
    ) -> str:
        """
        Normalize names.

        Legal suffix removal is applied only to COMPANY entities.
        """
        tokens = cls._tokens(name)

        if entity_type.upper() != "COMPANY":
            return " ".join(tokens)

        changed = True

        while changed and tokens:
            changed = False

            for suffix in cls.COMPANY_SUFFIXES:
                suffix_length = len(suffix)

                if (
                    len(tokens) >= suffix_length
                    and tuple(tokens[-suffix_length:]) == suffix
                ):
                    tokens = tokens[:-suffix_length]
                    changed = True
                    break

        return " ".join(tokens)

    @classmethod
    def canonical_key(
        cls,
        name: str,
        entity_type: str
    ) -> str:
        """Generate a canonical identity key."""
        normalized = cls.normalize_name(name, entity_type)

        return f"{entity_type.upper()}:{normalized}"

    def register(
        self,
        name: str,
        entity_type: str
    ) -> str:
        """Register an entity name and return its canonical key."""
        clean_name = name.strip()
        clean_type = entity_type.upper()

        if not clean_name:
            raise ValueError("Entity name cannot be empty")

        key = self.canonical_key(clean_name, clean_type)

        if key not in self._aliases:
            self._aliases[key] = set()
            self._entity_types[key] = clean_type
            self._display_names[key] = clean_name

        self._aliases[key].add(clean_name)

        # Prefer the most descriptive available original name.
        current_name = self._display_names[key]

        if len(clean_name) > len(current_name):
            self._display_names[key] = clean_name

        return key

    def resolve(self, name: str) -> set[str]:
        """
        Resolve a name against registered entities.

        Returns all matching canonical keys. More than one result
        indicates ambiguity and must not be silently resolved.
        """
        matches = set()

        for key, entity_type in self._entity_types.items():
            candidate_key = self.canonical_key(
                name,
                entity_type
            )

            if candidate_key == key:
                matches.add(key)

        return matches

    def get_aliases(self, key: str) -> list[str]:
        """Return all original names registered for an entity."""
        return sorted(
            self._aliases.get(key, set()),
            key=str.casefold
        )

    def get_display_name(self, key: str) -> str:
        """Return the selected canonical display name."""
        return self._display_names[key]
