export default {
	meta: { name: "freeflow" },
	rules: {
		"no-comments": {
			meta: {
				type: "suggestion",
				docs: {
					description:
						"Disallow comments. Say it in names, types or checks instead.",
				},
				messages: {
					comment:
						"Remove this comment. Say it in names, types or checks instead.",
				},
				schema: [],
			},
			create(context) {
				return {
					Program() {
						for (const comment of context.sourceCode.getAllComments()) {
							if (comment.type === "Shebang") continue;
							context.report({ loc: comment.loc, messageId: "comment" });
						}
					},
				};
			},
		},
	},
};
