#!/bin/bash
# Read-only: print the channel's Shorts list and per-video analytics from the YouTube Studio session open in Safari.
# Usage: read_studio.sh [channel_id]    (macOS; Safari > Develop > Allow JavaScript from Apple Events)
CHANNEL="${1:-UCu5iXNTjhAMcY6o8juhgUVA}"
BASE="https://studio.youtube.com/channel/$CHANNEL"
METRICS="VIEWS ENGAGED_VIEWS SHORTS_FEED_IMPRESSIONS_VTR AVERAGE_WATCH_PERCENTAGE AVERAGE_WATCH_TIME SUBSCRIBERS_NET_CHANGE RATINGS_LIKES SHARINGS"
QUERY="entity_type=CHANNEL&entity_id=$CHANNEL&time_period=lifetime&explore_type=TABLE_AND_CHART&metric=VIEWS&granularity=DAY"
for m in $METRICS; do QUERY="$QUERY&t_metrics=$m"; done
QUERY="$QUERY&dimension=VIDEO&o_column=VIEWS&o_direction=ANALYTICS_ORDER_DIRECTION_DESC"

osascript - "$BASE/videos/short" "$BASE/analytics/tab-overview/period-default/explore?$QUERY" <<'AS'
on run argv
  -- Studio keeps its tables inside shadow roots, so innerText alone misses them.
  set walker to "(function(){var o=[];function walk(n){if(n.shadowRoot)walk(n.shadowRoot);for(var c of n.childNodes){if(c.nodeType===3){var s=c.textContent.trim();if(s&&!/^(STYLE|SCRIPT)$/.test(c.parentNode.tagName))o.push(s)}else if(c.nodeType===1)walk(c)}}walk(document.body);return o.join('|')})()"
  set out to ""
  tell application "Safari"
    if (count of windows) is 0 then error "Safari has no window open"
    tell window 1 to set readTab to make new tab with properties {URL:item 1 of argv}
    try
      delay 10
      set out to "=== SHORTS LIST ===" & linefeed & (do JavaScript walker in readTab)
      set URL of readTab to item 2 of argv
      delay 12
      set out to out & linefeed & "=== PER-VIDEO TABLE ===" & linefeed & (do JavaScript walker in readTab)
    on error msg
      close readTab
      error msg
    end try
    close readTab
  end tell
  return out
end run
AS
