<%@ page contentType="text/html;charset=UTF-8" language="java" %>
<!doctype html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="description" content="Register your residential society and manage residents, maintenance, complaints, and notices with SocietEase.">
    <title>SocietEase | A better way to run your society</title>
    <link rel="canonical" href="https://societease.online/">
    <link rel="icon" href="favicon.ico">
    <meta property="og:type" content="website">
    <meta property="og:title" content="SocietEase | A better way to run your society">
    <meta property="og:description" content="One place for residents, maintenance, complaints, and notices.">
    <meta property="og:url" content="https://societease.online/">
    <meta property="og:image" content="https://societease.online/images/og-preview.jpg">
    <link rel="stylesheet" href="css/landing.css">
    <script src="js/landing-3d.js" defer></script>
</head>
<body>
    <header class="masthead shell">
        <a class="wordmark" href="index.jsp">
            <span class="mark" aria-hidden="true"><i></i><i></i><i></i></span>
            Societease
        </a>
        <nav aria-label="Primary">
            <a class="overview-link" href="#how-it-works">How it works</a>
            <a class="login-link" href="login.jsp">Log in</a>
            <a class="button button-dark nav-register" href="register.jsp">Register society</a>
        </nav>
    </header>

    <main>
        <section class="hero shell" aria-labelledby="hero-title">
            <div class="intro">
                <p class="eyebrow"><span></span> Residential society management</p>
                <h1 id="hero-title">A better way<br>to run your<br><em>society.</em></h1>
                <p class="lede">Bring maintenance, notices, complaints and resident records together in one place.</p>
                <div class="actions">
                    <a class="button button-accent" href="register.jsp" id="btn-register">Register your society</a>
                    <a class="text-link" href="#society-model">Explore the model</a>
                </div>
            </div>

            <figure class="model" id="society-model" aria-labelledby="model-title">
                <div class="viewfinder" aria-hidden="true"></div>
                <div class="model-heading">
                    <span id="model-title">The society model</span>
                    <span class="model-subtitle">Interactive preview</span>
                </div>
                <canvas id="societyScene" aria-label="Interactive 3D model of a residential complex with three towers" role="img">Three residential towers sit on a landscaped plaza.</canvas>
                <figcaption class="model-caption">
                    <div>
                        <strong id="model-label">After dark</strong>
                        <span id="model-description" aria-live="polite">Drag to turn. Tap a tower to zoom.</span>
                    </div>
                    <div class="model-controls" aria-label="Model controls">
                        <button type="button" id="rotate-left" aria-label="Rotate building left">&#8634;</button>
                        <button type="button" id="rotate-right" aria-label="Rotate building right">&#8635;</button>
                        <button type="button" id="model-zoom" aria-label="Zoom in on the model" aria-pressed="false">+</button>
                        <button type="button" id="lighting" aria-pressed="false">Daylight</button>
                    </div>
                </figcaption>
            </figure>
        </section>

        <section class="capabilities" id="how-it-works" aria-labelledby="features-title">
            <div class="shell">
                <div class="section-intro">
                    <h2 id="features-title">From move-in<br>to everyday living.</h2>
                    <p>Set up the places people live. Then give residents and managers a shared place to handle the work that keeps a community running.</p>
                </div>
                <div class="feature-list">
                    <article>
                        <span class="feature-icon icon-layout" aria-hidden="true"></span>
                        <h3>Map your society</h3>
                        <p>Organize towers, wings or individual homes, and give each unit a label that matches your layout.</p>
                    </article>
                    <article>
                        <span class="feature-icon icon-payment" aria-hidden="true"></span>
                        <h3>Collect maintenance</h3>
                        <p>Track maintenance dues and payments. Residents can pay online through Razorpay.</p>
                    </article>
                    <article>
                        <span class="feature-icon icon-message" aria-hidden="true"></span>
                        <h3>Keep residents informed</h3>
                        <p>Publish society notices and give residents a place to submit and follow up on complaints.</p>
                    </article>
                </div>
            </div>
        </section>

        <section class="closing shell">
            <div>
                <h2>Bring your society online.</h2>
                <p>Register your society and map out its homes.</p>
            </div>
            <a class="button button-dark" href="register.jsp">Register your society</a>
        </section>
    </main>

    <footer class="footer shell">
        <a class="wordmark" href="index.jsp">
            <span class="mark" aria-hidden="true"><i></i><i></i><i></i></span>
            Societease
        </a>
        <a class="login-link" href="login.jsp">Resident and manager login</a>
    </footer>
</body>
</html>
