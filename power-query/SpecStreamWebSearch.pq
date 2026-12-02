// Live web search on SpecStream's fast tier ($1 per 1,000 searches): title, URL, snippet and date.
// Needs the SpecStreamKey query from SpecStreamKey.pq.
let
    SearchFor = "best crm for startups",
    Results = 10,
    Response = Web.Contents(
        "https://api.specstream.ai",
        [
            RelativePath = "v1/web-search",
            Query = [q = SearchFor, num = Text.From(Results), speed = "fast"],
            Headers = [Authorization = "Bearer " & SpecStreamKey, Accept = "application/json"],
            ManualStatusHandling = {400, 401, 402, 403, 429, 500, 502, 503}
        ]
    ),
    Status = Value.Metadata(Response)[Response.Status],
    Reply = Json.Document(Response),
    Checked = if Status = 200 then Reply[data] else error Error.Record(
        "SpecStream answered HTTP " & Text.From(Status),
        try Reply[error][message] otherwise try Reply[error] otherwise "Set SpecStreamKey to a key from specstream.ai/workspace"
    ),
    Sources = Table.FromRecords(Checked[sources], {"title", "url", "snippet", "published"}, MissingField.UseNull),
    Typed = Table.TransformColumnTypes(
        Sources, {{"title", type text}, {"url", type text}, {"snippet", type text}, {"published", type text}}
    )
in
    Typed
