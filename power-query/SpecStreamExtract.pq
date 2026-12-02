// The main text of web pages, PDFs or Office files as Markdown ($0.80 per 1,000 pages), up to 20 at once.
// Needs the SpecStreamKey query from SpecStreamKey.pq.
let
    Urls = {"https://www.fdic.gov/bank-failures"},
    Response = Web.Contents(
        "https://api.specstream.ai",
        [
            RelativePath = "v1/extract",
            Headers = [Authorization = "Bearer " & SpecStreamKey, #"Content-Type" = "application/json", Accept = "application/json"],
            Content = Json.FromValue([urls = Urls, format = "markdown"]),
            ManualStatusHandling = {400, 401, 402, 403, 429, 500, 502, 503}
        ]
    ),
    Status = Value.Metadata(Response)[Response.Status],
    Reply = Json.Document(Response),
    Checked = if Status = 200 then Reply[data] else error Error.Record(
        "SpecStream answered HTTP " & Text.From(Status),
        try Reply[error][message] otherwise try Reply[error] otherwise "Set SpecStreamKey to a key from specstream.ai/workspace"
    ),
    Pages = Table.FromRecords(Checked[results], {"url", "status", "title", "published", "text"}, MissingField.UseNull),
    Typed = Table.TransformColumnTypes(
        Pages, {{"url", type text}, {"status", type text}, {"title", type text}, {"published", type text}, {"text", type text}}
    )
in
    Typed
