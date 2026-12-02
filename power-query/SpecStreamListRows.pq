// Every row of a SpecStream list dated on or after Since, up to MaxCents of spend, cursor followed for you.
// A row you already had from the same list comes again free, so a scheduled refresh pays only for new rows.
// The Monthly Pro Pass ($49 a month) includes 5,000 ready list rows a month.
// Needs the SpecStreamKey query from SpecStreamKey.pq.
let
    Page = "/data/crowdfunding",
    Since = "2026-11-01",
    MaxCents = 500,
    Call = (cursor as text, left as number) =>
        let
            Response = Web.Contents(
                "https://api.specstream.ai",
                [
                    RelativePath = "v1/data/lists/rows",
                    Query = [page = Page, since = Since, limit = "100", max_cents = Text.From(left)]
                        & (if cursor = "" then [] else [cursor = cursor]),
                    Headers = [Authorization = "Bearer " & SpecStreamKey, Accept = "application/json"],
                    ManualStatusHandling = {400, 401, 402, 403, 429}
                ]
            ),
            Status = Value.Metadata(Response)[Response.Status],
            Reply = Json.Document(Response)
        in
            [Status = Status, Reply = Reply],
    Info = Json.Document(Web.Contents("https://api.specstream.ai", [RelativePath = "v1/data/lists", Query = [page = Page]])),
    Columns = Info[columns],
    First = Call("", MaxCents),
    Pages = List.Generate(
        () => [Step = First, Spent = 0],
        each [Step][Status] = 200,
        each
            let
                Reply = [Step][Reply],
                Spent = [Spent] + (if Reply[price_cents]? = null then 0 else Reply[price_cents]),
                Cursor = Reply[next_cursor]?
            in
                if Cursor = null or Cursor = "" or Spent >= MaxCents
                then [Step = [Status = 0, Reply = null], Spent = Spent]
                else [Step = Call(Cursor, MaxCents - Spent), Spent = Spent],
        each [Step][Reply]
    ),
    Checked = if First[Status] = 200 then Pages else error Error.Record(
        "SpecStream answered HTTP " & Text.From(First[Status]),
        try First[Reply][error][message] otherwise "Set SpecStreamKey to a key from specstream.ai/workspace"
    ),
    ToTable = (reply as record) as table =>
        let
            Rows = reply[rows]
        in
            if List.IsEmpty(Rows) then #table(Columns, {})
            else if Value.Is(Rows{0}, type record) then Table.FromRecords(Rows, Columns, MissingField.UseNull)
            else Table.FromRows(Rows, Columns),
    Combined = Table.Combine(List.Transform(Checked, ToTable)),
    AsText = Table.TransformColumnTypes(Combined, List.Transform(Columns, each {_, type text}))
in
    AsText
