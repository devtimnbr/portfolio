---
title: 'COINFEEDPRO Under the Hood: RSS, FinBERT and Live Updates with Flask'
description: 'COINFEEDPRO collects crypto news from several RSS feeds, rates the mood of every headline with a finance language model and pushes new articles to the browser without a reload. Here is how the pieces work, and the bug that made it stop.'
metaDescription: 'How COINFEEDPRO collects crypto news from RSS feeds, rates every headline with FinBERT and pushes new articles to the browser live with Flask.'
author: 'Tim Neubauer'
date: '2024-07-14'
block: 852123
img: '/blog/coinfeedpro-under-the-hood.webp'
imgAlt: 'Title graphic: "COINFEEDPRO under the hood."'
tags: ['python', 'flask', 'machine-learning', 'websockets']
draft: false
---

[COINFEEDPRO](https://coinfeedpro.com) is a news aggregator for crypto. It started in November 2023 as a project for CS50: one page that collects the headlines from several crypto news sites, lets you choose which sources you want to see, and updates itself while it is open.

It has been running since then. This week I fixed a bug that had made it stop picking up new articles now and then, which was a good reason to write down how it works.

## The Stack

Nothing about it is exotic:

- **Flask** renders the page with Jinja templates and serves a small JSON API.
- **SQLite** stores feed sources, articles and votes in a single file.
- **feedparser** and **BeautifulSoup** read the RSS feeds and strip the HTML out of titles and summaries.
- **Hugging Face Transformers** runs a sentiment model on every new article.
- **Flask-SocketIO** pushes new articles and votes to every open browser.
- **Tailwind CSS** and a few plain JavaScript files for the frontend: feed selection, infinite scroll, dark mode, voting.

## A Background Loop Instead of a Job Queue

Every five minutes a background thread goes through all feed sources, looks for new articles and checks for new votes:

```python
def start_background_task(socketio):
    while True:
        check_articles(socketio)
        check_votes(socketio)
        time.sleep(300)
```

An article counts as new if its link is not in the database yet for that source. For each new one, the loop cleans up the title and summary, takes the thumbnail from the feed (or the source's logo if there is none), runs the sentiment analysis and stores it. At the end, all new articles go out to every connected browser in one Socket.IO event:

```python
def check_articles(socketio):
    articles = fetch_and_store_articles()
    if len(articles) > 0:
        socketio.emit('new_articles_event', articles)
```

In the browser, the "Latest" page listens for that event and puts the new cards at the top of the list. Votes work the same way: the loop collects every article that got votes since the last check and sends the new counts, so a vote on one screen shows up on all the others within five minutes.

For a site with a handful of sources, a thread with `sleep` is enough. No Celery, no Redis, no cron.

## Bullish, Bearish or Neutral

The part people ask about is the sentiment label on every article. The first version used [TextBlob](https://textblob.readthedocs.io/), which gives every text a polarity between −1 and 1. That works for movie reviews, but finance headlines have their own vocabulary. "Bitcoin breaks resistance" is good news, and a general-purpose model has no idea.

A few days later I switched to [FinBERT](https://huggingface.co/yiyanghkust/finbert-tone), a BERT model trained on financial texts. It sorts a text into three classes, which map nicely onto what crypto readers want to know:

```python
model_name = "yiyanghkust/finbert-tone"
tokenizer = BertTokenizer.from_pretrained(model_name)
model = BertForSequenceClassification.from_pretrained(model_name)

def analyze_sentiment(title="", summary=""):
    input_text = "Title: " + title + " | Summary: " + summary
    inputs = tokenizer(input_text, return_tensors="pt", max_length=512, truncation=True)
    predicted_class = model(**inputs).logits.argmax().item()
    return {0: "Neutral", 1: "Bullish", 2: "Bearish"}[predicted_class]
```

The model runs on the CPU, once per new article, inside the background loop. The label is stored with the article, so the page never waits for it.

### The mood of the day

The header shows one overall label for the last 24 hours. Simply counting labels does not work: most headlines are neutral, so the day would almost always be "Neutral". The count of neutral articles is therefore weighted at a quarter before the largest group wins:

```python
sentiment_counts = {label: count for label, count in results}
sentiment_counts['Neutral'] = sentiment_counts['Neutral'] * (1 / 4)
```

The factor is a judgment call, not science. It is there so that a day with a clear trend in the non-neutral headlines actually shows that trend.

## Your Feeds, Without an Account

There is no login. Which sources you see is stored in a cookie with a list of feed IDs. Flask reads it on the server and filters the articles in SQL, so the first page already contains only your sources, without a flash of content you deselected.

Infinite scroll asks `/articles` for the next 20 items with the same filter and appends them to the list.

Votes are also anonymous. To stop the same person from voting ten times, each vote stores an identifier built from the IP address and the user agent.

## The Bug: A Loop That Silently Stopped

Now and then, COINFEEDPRO stopped showing new articles. The page still worked and the old articles were there, but nothing new came in until the app was restarted.

The parsing itself was already protected: every feed and every single entry had its own `try` block, so one broken entry could not stop the others. The problem was everything *around* those blocks. Opening the database connection, reading the list of sources and the final `commit` were not protected at all, and neither was the loop in the background thread:

```python
def start_background_task(socketio):
    while True:
        check_articles(socketio)   # an exception here ...
        check_votes(socketio)
        time.sleep(300)            # ... and this line is never reached again
```

Any exception that got that far ended the thread. Flask kept serving pages from the same process, so from the outside everything looked fine. There was just nobody fetching feeds anymore. SQLite makes this more likely than it sounds: the web requests write votes to the same file, and a write at the wrong moment can make another one fail with "database is locked".

The fix wraps the whole run in `try`/`except`/`finally`, so the connection is always closed and an error is logged instead of ending the thread:

```python
def fetch_and_store_articles():
    new_articles = []
    try:
        conn = create_connection()
        cursor = conn.cursor()
        ...  # read sources, parse feeds, insert articles
        conn.commit()
    except Exception as e:
        logging.error(f"Error with database operation: {str(e)}")
    finally:
        if conn:
            conn.close()
    return new_articles
```

The `print` statements became proper logging, so the next problem shows up in the container logs with a reason. And the background thread is now a daemon thread, so it no longer keeps the process alive on its own when the server shuts down.

## What I Would Do Differently

- **Protect the loop, not only the work.** The cleanest fix is a `try` around each iteration of the `while True` itself. Then *no* error, in any of the steps, can end the thread. The vote check still runs without that protection, so this is next on the list.
- **Vote identifiers would not use Python's `hash()`.** It is salted per process, so the same visitor gets a different identifier after every restart. A real hash function like SHA-256 with a fixed salt would be stable.
- **The model makes the image big.** PyTorch and Transformers are by far the largest part of the Docker image. For three labels on short texts, a smaller model or an API would be worth a look.

For a CS50 project that went from idea to production in a few weeks, it has held up well. And reading crypto news sorted by mood is still more fun than it should be.
