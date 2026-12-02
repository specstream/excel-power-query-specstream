// A query named SpecStreamKey that holds your API key, read by the queries that need one.
// Create a key under Agents & API at https://specstream.ai/workspace ($2 of free credit, no card).
// When Excel asks how to connect to https://api.specstream.ai, choose Anonymous: the key travels
// in the Authorization header that these queries set.
"your_specstream_api_key" meta [IsParameterQuery = true, Type = "Text", IsParameterQueryRequired = true]
