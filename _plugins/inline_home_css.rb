# Inlines the compiled main.css into the home pages (/, /de/, /fr/, ...) in
# place of their <link rel="stylesheet">. The home page is where most visits
# land and its first paint was the slowest: the render-blocking stylesheet
# request (and the occasional slow GitHub Pages response for it) sat in front
# of everything, including the map tile prefetch. Other pages keep the linked,
# cacheable stylesheet.
#
# Runs after rendering, so it needs no Liquid support; a build tool that skips
# Ruby plugins just serves the linked stylesheet.

module GameClub
  module InlineHomeCss
    LINK = %r{<link rel="stylesheet" href="[^"]*/assets/css/main\.css\?v=\d+">}

    def self.run(site)
      css_page = site.pages.find { |p| p.path == "assets/css/main.scss" }
      return unless css_page && css_page.output

      # Relative URLs in the stylesheet resolve against /assets/css/; inline
      # they would resolve against the page, so make the font paths absolute.
      css = css_page.output.gsub('url("../', "url(\"#{site.baseurl}/assets/")

      count = 0
      site.pages.each do |page|
        next unless page.data["layout"] == "home" && page.output
        replaced = page.output.sub(LINK) { "<style>#{css}</style>" }
        next if replaced.equal?(page.output) || replaced == page.output
        page.output = replaced
        count += 1
      end
      Jekyll.logger.info "InlineHomeCss:", "inlined main.css into #{count} home pages"
    end
  end
end

Jekyll::Hooks.register :site, :post_render do |site|
  GameClub::InlineHomeCss.run(site)
end
