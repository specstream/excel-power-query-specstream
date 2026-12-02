// SpecStream public data lists whose names match your words, largest first. No key needed.
let
    Words = "bank failures texas",
    Reply = Json.Document(
        Web.Contents(
            "https://api.specstream.ai",
            [RelativePath = "v1/data/lists/search", Query = [q = Words, limit = "50"]]
        )
    ),
    Lists = Table.FromRecords(Reply[lists], {"page", "title", "rows", "price_usd"}, MissingField.UseNull),
    Typed = Table.TransformColumnTypes(
        Lists, {{"page", type text}, {"title", type text}, {"rows", Int64.Type}, {"price_usd", Currency.Type}}
    ),
    WithLink = Table.AddColumn(Typed, "url", each "https://specstream.ai" & [page], type text)
in
    WithLink
