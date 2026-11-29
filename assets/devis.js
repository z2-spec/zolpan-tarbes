/* ==========================================================================
   Zolpan Tarbes — demande de devis
   Aucun serveur, aucune dependance. La soumission valide les champs, compose
   un recapitulatif lisible et propose trois sorties : appeler, copier,
   e-mail. Pour brancher un vrai envoi, renseigner data-endpoint sur le <form>
   (Formspree, Web3Forms, fonction serverless) : le POST part alors en JSON.
   ========================================================================== */
(function () {
  "use strict";

  var STORE = {
    name: "Zolpan Tarbes",
    address: "Chemin de Cognac, 65000 Tarbes",
    tel: "+33562518080",
    phone: "05 62 51 80 80"
  };

  /* Laisser vide tant qu'aucune adresse de magasin n'est confirmee : le bouton
     e-mail disparait et seules l'appel et la copie restent. */
  var CONTACT_EMAIL = "";

  /* Horodatage du chargement : un formulaire rempli en moins de 2,5 s n'a pas
     ete rempli par un humain. */
  var ouvertureForm = Date.now();
  /* Verrou de soumission : deux clics rapides ne doivent pas produire deux
     demandes. */
  var envoiEnCours = false;

  var PROJETS = {
    interieur: "Peinture intérieure",
    facade: "Façade et extérieur",
    sol: "Revêtement de sol",
    bois: "Bois et métal",
    couleur: "Conseil couleur / teinte",
    autre: "Autre demande"
  };

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(sel));
  }

  function norm(s) { return String(s == null ? "" : s).trim(); }

  /* Plafond dur sur chaque champ. maxlength est une indication du navigateur :
     une extension, un script collé dans la console ou un DOM modifié la
     contournent. Le plafond est donc appliqué à la lecture, pas seulement au
     balisage, sinon un champ peut porter des mégaoctets jusqu'au récapitulatif
     et jusqu'au POST. */
  function borne(v, max) { return norm(v).slice(0, max); }

  /* Un numero francais : 10 chiffres, separateurs libres, +33 accepte. */
  function telOk(v) {
    var d = norm(v).replace(/[^\d+]/g, "");
    if (d.indexOf("+33") === 0) d = "0" + d.slice(3);
    return /^0\d{9}$/.test(d);
  }

  function mailOk(v) {
    return /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(norm(v));
  }

  function fieldOf(input) { return input.closest(".field"); }

  function setError(input, message) {
    var field = fieldOf(input);
    if (!field) return;
    field.classList.add("is-invalid");
    input.setAttribute("aria-invalid", "true");
    var err = field.querySelector(".field-error");
    if (err) {
      err.textContent = message;
      err.hidden = false;
    }
  }

  function clearError(input) {
    var field = fieldOf(input);
    if (!field) return;
    field.classList.remove("is-invalid");
    input.removeAttribute("aria-invalid");
    var err = field.querySelector(".field-error");
    if (err) err.hidden = true;
  }

  /* ---------- recap ------------------------------------------------------- */
  function buildRecap(data) {
    var lines = [];
    lines.push("Demande de devis — " + STORE.name);
    lines.push(STORE.address);
    lines.push("");
    lines.push("Nom          : " + data.nom);
    if (data.societe) lines.push("Société      : " + data.societe);
    lines.push("Téléphone    : " + data.tel);
    if (data.email) lines.push("E-mail       : " + data.email);
    lines.push("Projet       : " + (PROJETS[data.projet] || data.projet));
    if (data.teinte) lines.push("Teinte       : " + data.teinte);
    if (data.surface) lines.push("Surface      : " + data.surface + " m²");
    if (data.delai) lines.push("Échéance     : " + data.delai);
    lines.push("");
    lines.push("Message :");
    lines.push(data.message);
    lines.push("");
    lines.push("Envoyé depuis le site — " + new Date().toLocaleString("fr-FR"));
    return lines.join("\n");
  }

  function renderRecap(text) {
    var box = document.getElementById("devis-recap");
    if (!box) return null;
    var pre = box.querySelector("pre");
    if (pre) pre.textContent = text;
    box.hidden = false;

    var mail = box.querySelector("[data-recap-mail]");
    if (mail) {
      if (CONTACT_EMAIL) {
        mail.hidden = false;
        mail.setAttribute(
          "href",
          "mailto:" + CONTACT_EMAIL +
            "?subject=" + encodeURIComponent("Demande de devis — " + STORE.name) +
            "&body=" + encodeURIComponent(text)
        );
      } else {
        mail.hidden = true;
      }
    }
    return box;
  }

  /* ---------- validation -------------------------------------------------- */
  function validate(form) {
    var errors = [];

    /* Anti-robot : pot de miel rempli, ou formulaire soumis plus vite qu'un
       humain ne peut le remplir. Le refus est muet pour ne pas aider un script
       a s'adapter. */
    var piege = form.elements["_hp"];
    if (piege && norm(piege.value)) {
      var faux = form.elements.nom;
      setError(faux, "La demande n'a pas pu être envoyée. Appelez le 05 62 51 80 80.");
      errors.push(faux);
      return errors;
    }
    if (Date.now() - ouvertureForm < 2500) {
      var tot = form.elements.nom;
      setError(tot, "Patientez une seconde, puis renvoyez : la page vient de s'ouvrir.");
      errors.push(tot);
      return errors;
    }

    var nom = form.elements.nom;
    if (!norm(nom.value)) { setError(nom, "Indiquez votre nom."); errors.push(nom); }
    else if (norm(nom.value).length > 80) { setError(nom, "Le nom est trop long (80 caractères maximum)."); errors.push(nom); }
    else clearError(nom);

    var tel = form.elements.tel;
    if (!norm(tel.value)) { setError(tel, "Un numéro est nécessaire pour vous rappeler."); errors.push(tel); }
    else if (!telOk(tel.value)) { setError(tel, "Numéro incomplet — 10 chiffres, ou +33 suivi du numéro."); errors.push(tel); }
    else clearError(tel);

    var email = form.elements.email;
    if (norm(email.value) && !mailOk(email.value)) {
      setError(email, "Cette adresse e-mail semble incomplète.");
      errors.push(email);
    } else clearError(email);

    var projet = form.elements.projet;
    if (!norm(projet.value)) { setError(projet, "Choisissez le type de projet."); errors.push(projet); }
    else clearError(projet);

    var message = form.elements.message;
    if (norm(message.value).length < 10) {
      setError(message, "Décrivez la demande en une phrase au moins (10 caractères).");
      errors.push(message);
    } else if (norm(message.value).length > 2000) {
      setError(message, "La description est trop longue (2 000 caractères maximum).");
      errors.push(message);
    } else clearError(message);

    var rgpd = form.elements.rgpd;
    if (!rgpd.checked) {
      var wrap = rgpd.closest(".check");
      if (wrap) wrap.classList.add("is-invalid");
      rgpd.setAttribute("aria-invalid", "true");
      errors.push(rgpd);
    } else {
      var wrap2 = rgpd.closest(".check");
      if (wrap2) wrap2.classList.remove("is-invalid");
      rgpd.removeAttribute("aria-invalid");
    }

    return errors;
  }

  function readForm(form) {
    return {
      nom: borne(form.elements.nom.value, 80),
      societe: borne(form.elements.societe.value, 80),
      tel: borne(form.elements.tel.value, 20),
      email: borne(form.elements.email.value, 120),
      projet: borne(form.elements.projet.value, 20),
      teinte: borne(form.elements.teinte.value, 60),
      surface: borne(form.elements.surface.value, 6),
      delai: borne(form.elements.delai.value, 30),
      message: borne(form.elements.message.value, 2000)
    };
  }

  /* ---------- prefill ----------------------------------------------------- */
  function prefill(form) {
    var params = new URLSearchParams(window.location.search);
    var map = {
      teinte: "teinte",
      projet: "projet",
      surface: "surface",
      delai: "delai",
      q: "message",
      message: "message"
    };

    /* Le pré-remplissage vient de l'URL : n'importe qui peut fabriquer un lien
       avec un ?q= de plusieurs mégaoctets. Chaque champ reçoit son plafond, le
       même qu'à la lecture, pour qu'un lien hostile ne puisse pas noyer la page
       ni le formulaire. */
    var PLAFOND = {
      nom: 80, societe: 80, tel: 20, email: 120,
      teinte: 60, surface: 6, delai: 30, message: 2000
    };

    Object.keys(map).forEach(function (key) {
      var value = params.get(key);
      if (!value) return;
      var input = form.elements[map[key]];
      if (!input) return;
      if (key === "projet") {
        if (PROJETS[value]) input.value = value;
        return;
      }
      if (input.value) return;
      input.value = value.slice(0, PLAFOND[map[key]] || 120);
    });
  }

  /* ---------- init -------------------------------------------------------- */
  function init() {
    var form = document.getElementById("devis-form");
    if (!form) return;

    prefill(form);

    var status = document.getElementById("devis-status");
    var submit = form.querySelector('[type="submit"]');
    var endpoint = form.getAttribute("data-endpoint") || "";

    /* Un champ rempli par un robot : on fait semblant d'accepter, on n'envoie
       rien. Aucun message d'erreur, sinon le robot apprend. */
    var hp = form.elements["_hp"];

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      if (envoiEnCours) { return; }

      if (hp && norm(hp.value)) {
        if (status) status.textContent = "Demande enregistrée.";
        form.hidden = true;
        return;
      }

      var errors = validate(form);

      if (errors.length) {
        if (status) status.textContent = "Il reste " + errors.length + " champ" +
          (errors.length > 1 ? "s" : "") + " à corriger.";
        errors[0].focus();
        return;
      }

      envoiEnCours = true;
      var data = readForm(form);
      var text = buildRecap(data);

      if (submit) { submit.disabled = true; submit.textContent = "Envoi…"; }

      function done() {
        if (submit) { submit.disabled = false; submit.textContent = "Composer ma demande"; }
        form.hidden = true;
        var box = renderRecap(text);
        if (box) {
          box.setAttribute("tabindex", "-1");
          box.focus();
          box.scrollIntoView({ behavior: "smooth", block: "center" });
        }
        if (status) status.textContent = "";
      }

      if (!endpoint) {
        /* Pas de serveur : on compose, on affiche, on laisse choisir la sortie. */
        done();
        return;
      }

      fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(data)
      })
        .then(function (r) {
          if (!r.ok) throw new Error("HTTP " + r.status);
          done();
        })
        .catch(function () {
          envoiEnCours = false;
          if (submit) { submit.disabled = false; submit.textContent = "Composer ma demande"; }
          if (status) {
            status.textContent =
              "L'envoi automatique a échoué. Votre demande est prête ci-dessous : " +
              "appelez le " + STORE.phone + " ou copiez le récapitulatif.";
          }
          var box = renderRecap(text);
          if (box) box.hidden = false;
        });
    });

    /* Le bouton copier : presse-papiers moderne, repli sur un textarea. */
    var copy = document.querySelector("[data-recap-copy]");
    if (copy) {
      copy.addEventListener("click", function () {
        var pre = document.querySelector("#devis-recap pre");
        if (!pre) return;
        var text = pre.textContent;

        function ok() {
          copy.textContent = "Copié";
          window.setTimeout(function () { copy.textContent = "Copier le récapitulatif"; }, 2200);
        }

        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(ok, fallback);
        } else {
          fallback();
        }

        function fallback() {
          var ta = document.createElement("textarea");
          ta.value = text;
          ta.setAttribute("readonly", "");
          ta.style.position = "fixed";
          ta.style.left = "-9999px";
          document.body.appendChild(ta);
          ta.select();
          try { document.execCommand("copy"); ok(); } catch (e) { /* rien */ }
          document.body.removeChild(ta);
        }
      });
    }

    /* Effacer l'erreur des qu'on corrige : pas de rouge qui reste. */
    $$("input, select, textarea", form).forEach(function (input) {
      input.addEventListener("input", function () {
        if (fieldOf(input) && fieldOf(input).classList.contains("is-invalid")) {
          clearError(input);
        }
      });
    });

    var restart = document.querySelector("[data-recap-restart]");
    if (restart) {
      restart.addEventListener("click", function () {
        var box = document.getElementById("devis-recap");
        if (box) box.hidden = true;
        form.hidden = false;
        form.reset();
        prefill(form);
        var first = form.elements.nom;
        if (first) first.focus();
      });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
