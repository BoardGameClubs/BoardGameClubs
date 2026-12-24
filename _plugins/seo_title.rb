require "jekyll-seo-tag"

# Listings have a `name` but no `title`, so Jekyll makes one up from the
# filename and jekyll-seo-tag shares that ("1 Tcg Club Nuernberg E V").
# Overridden here rather than by setting `title`, which the tag would run
# through Markdown: "1. TCG Club" would become a list item and lose its number.
module GameClubSeoTitle
  def page_title
    return super unless %w[clubs events].include?(page["collection"]) && page["name"]

    @page_title ||= filters.escape_once(page["name"])
  end
end

Jekyll::SeoTag::Drop.prepend(GameClubSeoTitle)
