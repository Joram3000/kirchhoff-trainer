<script lang="ts">
  import TheoryCard from './TheoryCard.svelte';
</script>

<!-- Netwerken A: Hambley ch. 3 (§3.1–3.6) and §5.1, in the order of the homework sheet. -->
<section class="theory">
  <h2 class="theory-heading" data-week="§3.1–3.3">§3.1–3.3 · Capaciteit (pp. 148–162)</h2>

  <TheoryCard title="De condensator">
    <p>
      Twee geleidende platen met daartussen een <b>diëlektricum</b>: een isolator, zoals lucht, mica, polyester,
      keramiek of glas. Stroom die de ene plaat op loopt, duwt evenveel lading van de andere plaat af — zo lijkt er
      stroom "door" de condensator te lopen, terwijl er geen lading door het diëlektricum gaat.
    </p>
    <div class="formula">q = C·v &nbsp;·&nbsp; C in farad (F) = C/V</div>
    <p>Op de + plaat zit +q, op de andere −q; netto is de condensator neutraal.</p>
    <p>
      Gevoel krijgen voor de formules? In de <b>Speeltuin</b> zie je de condensator als een emmer: de pomp is de stroom,
      de waterhoogte de spanning en de bodem de capaciteit.
    </p>
  </TheoryCard>

  <TheoryCard title="Stroom, spanning, vermogen en energie">
    <p>Met de passieve referentie (i loopt de + klem in):</p>
    <div class="formula">i = C · dv/dt</div>
    <div class="formula">v(t) = v(t<sub>0</sub>) + (1/C) ∫<sub>t₀</sub><sup>t</sup> i dt</div>
    <div class="formula">p = v·i &nbsp;·&nbsp; w = ½·C·v² = q²/(2C)</div>
    <p>
      <b>Uit een v-grafiek</b>: op een recht stuk is dv/dt de helling, dus i is daar constant. Een vlak stuk geeft i = 0.
    </p>
    <p>
      <b>Uit een i-grafiek</b>: de verandering van v is de <b>oppervlakte</b> onder de i-grafiek gedeeld door C (onder de
      as telt negatief). Vergeet de beginspanning niet.
    </p>
    <p>
      Handige eenheden: µF · V/ms = mA, en mA · ms = µC, µC / µF = V. Het vermogen kan negatief zijn: dan geeft de
      condensator opgeslagen energie terug. Hij levert nooit meer dan erin is gestopt (passief element).
    </p>
  </TheoryCard>

  <TheoryCard title="Gedrag om te onthouden">
    <p>
      <b>De spanning over een C kan niet springen</b> — dat zou een oneindig grote stroom vragen.
    </p>
    <p>
      <b>Bij gelijkspanning</b> (v constant) is dv/dt = 0, dus i = 0: in DC-schakelingen gedraagt een condensator zich
      als een <b>open verbinding</b>.
    </p>
    <p>
      Constante stroom → de spanning verandert lineair: dv/dt = I/C. Zo duurt ontladen van v<sub>0</sub> naar 0 V met
      een vaste stroom t = C·v<sub>0</sub>/I.
    </p>
  </TheoryCard>

  <TheoryCard title="Serie en parallel — andersom dan weerstanden">
    <div class="formula">C<sub>parallel</sub> = C<sub>1</sub> + C<sub>2</sub> + …</div>
    <div class="formula">1/C<sub>serie</sub> = 1/C<sub>1</sub> + 1/C<sub>2</sub> + … &nbsp;·&nbsp; twee: C<sub>1</sub>C<sub>2</sub>/(C<sub>1</sub>+C<sub>2</sub>)</div>
    <p>
      Parallel = meer plaatoppervlak; serie = een dikker diëlektricum. Ongeladen condensatoren in serie krijgen
      <b>dezelfde lading</b> q, dus v<sub>k</sub> = q/C<sub>k</sub>: de kleinste C krijgt de grootste spanning.
    </p>
    <p>
      Maximaal met n gelijke condensatoren: alles parallel (n·C). Minimaal: alles in serie (C/n).
    </p>
  </TheoryCard>

  <TheoryCard title="Vlakke-plaatcondensator (§3.3)">
    <div class="formula">C = ε·A/d &nbsp;·&nbsp; ε = ε<sub>r</sub>·ε<sub>0</sub></div>
    <div class="formula">ε<sub>0</sub> ≈ 8,85·10⁻¹² F/m</div>
    <p>
      Geldt als d veel kleiner is dan de afmetingen van de platen. Reken alles om naar m en m². ε<sub>r</sub> (tabel 3.1):
      lucht 1,0 · polyester 3,4 · siliciumdioxide 3,9 · kwarts 4,3 · diamant 5,5 · mica 7,0 · water 78,5.
    </p>
    <p>
      <b>Constructie</b>: twee metaalfolies met diëlektrische lagen ertussen worden <b>opgerold</b>; de folies zijn
      verschoven zodat aan elke kant één folie contact maakt. Een dun diëlektricum geeft veel capaciteit, maar een lagere
      maximale spanning (doorslag). <b>Elektrolytische</b> condensatoren: veel capaciteit per volume, maar alleen
      geschikt voor één polariteit.
    </p>
    <p>
      <b>Losgekoppeld</b> blijft de lading gelijk. Platen verder uit elkaar → C kleiner → v = q/C groter en w = q²/(2C)
      groter: de extra energie komt uit de mechanische arbeid om de (elkaar aantrekkende) platen uit elkaar te trekken.
    </p>
    <p>
      <b>Parasitaire effecten</b>: serieweerstand R<sub>s</sub> (platen), serie-inductantie L<sub>s</sub>, en
      lekweerstand R<sub>p</sub> door het diëlektricum.
    </p>
  </TheoryCard>

  <h2 class="theory-heading" data-week="§3.4–3.6">§3.4–3.6 · Inductantie (pp. 162–172)</h2>

  <TheoryCard title="De spoel">
    <p>
      Een draad gewikkeld rond een kern. Stroom maakt een magnetisch veld; verandert de stroom, dan verandert het veld en
      wordt er een spanning opgewekt die de verandering tegenwerkt. Inductantie in henry (H).
    </p>
    <div class="formula">v = L · di/dt</div>
    <div class="formula">i(t) = i(t<sub>0</sub>) + (1/L) ∫<sub>t₀</sub><sup>t</sup> v dt</div>
    <div class="formula">p = v·i &nbsp;·&nbsp; w = ½·L·i²</div>
    <p>
      Precies de condensator met v en i (en C en L) verwisseld. <b>Uit een i-grafiek</b>: v = L × helling.
      <b>Uit een v-grafiek</b>: Δi = oppervlakte onder de v-grafiek gedeeld door L.
    </p>
  </TheoryCard>

  <TheoryCard title="Gedrag om te onthouden">
    <p><b>De stroom door een L kan niet springen</b> — dat zou een oneindig grote spanning vragen.</p>
    <p>
      <b>Bij gelijkstroom</b> (i constant) is di/dt = 0, dus v = 0: in DC-schakelingen gedraagt een spoel zich als een
      <b>kortsluiting</b>.
    </p>
    <p>
      Constante spanning → de stroom verandert lineair: di/dt = V/L (P3.51). Om de stroom in Δt van i<sub>1</sub> naar
      i<sub>2</sub> te brengen is v = L·Δi/Δt nodig (P3.52).
    </p>
    <p>
      Vloeistofanalogie: de stroom is als water in een lange buis — de massa (inductantie) verzet zich tegen versnellen
      en afremmen.
    </p>
  </TheoryCard>

  <TheoryCard title="Serie en parallel — net als weerstanden">
    <div class="formula">L<sub>serie</sub> = L<sub>1</sub> + L<sub>2</sub> + …</div>
    <div class="formula">1/L<sub>parallel</sub> = 1/L<sub>1</sub> + 1/L<sub>2</sub> + … &nbsp;·&nbsp; twee: L<sub>1</sub>L<sub>2</sub>/(L<sub>1</sub>+L<sub>2</sub>)</div>
    <p>
      Een gewenste waarde maken met een extra spoel: groter dan je hebt → in serie bijzetten; kleiner → parallel (P3.65).
      Maximaal met n gelijke spoelen: alles in serie (n·L); minimaal: alles parallel (L/n).
    </p>
  </TheoryCard>

  <TheoryCard title="Praktische spoelen (§3.6, alleen lezen)">
    <p>
      IJzeren kernen bestaan uit dunne, van elkaar geïsoleerde <b>lamellen</b> om <b>wervelstromen</b> (en dus
      kernverlies) te beperken; ook ferrietkernen (isolerend ijzeroxide) of ijzerpoeder in een bindmiddel helpen.
    </p>
    <p>
      Model van een echte spoel: serieweerstand R<sub>s</sub> (de draad), parallelcapaciteit C<sub>p</sub> tussen de
      windingen, en parallelweerstand R<sub>p</sub> voor het kernverlies.
    </p>
  </TheoryCard>

  <TheoryCard title="Condensator en spoel naast elkaar">
    <p>
      <b>C</b>: i = C·dv/dt · w = ½Cv² · v springt niet · DC: open · parallel optellen.<br />
      <b>L</b>: v = L·di/dt · w = ½Li² · i springt niet · DC: kortsluiting · serie optellen.
    </p>
  </TheoryCard>

  <h2 class="theory-heading" data-week="§5.1">§5.1 · Sinusvormige stromen en spanningen (pp. 236–242)</h2>

  <TheoryCard title="De sinusoïde">
    <div class="formula">v(t) = V<sub>m</sub> cos(ωt + θ)</div>
    <div class="formula">ω = 2πf = 2π/T &nbsp;·&nbsp; f = 1/T</div>
    <p>
      V<sub>m</sub> is de piekwaarde, ω de hoekfrequentie (rad/s), f de frequentie (Hz), T de periode en θ de fasehoek.
      ωt staat in radialen, θ meestal in graden — reken θ om als je een waarde invult.
    </p>
    <p>
      Schrijf altijd als <b>cosinus</b>: sin z = cos(z − 90°). Breng θ terug tussen −180° en 180° door 360° op te tellen
      of af te trekken.
    </p>
  </TheoryCard>

  <TheoryCard title="Piek, fase en tijd">
    <p>
      De cosinus is maximaal als het argument 0 is: ωt + θ = 0. De eerste positieve piek ligt dus op
    </p>
    <div class="formula">t<sub>max</sub> = (−θ/360°) · T &nbsp;(θ ≤ 0)</div>
    <p>
      Is θ positief, dan was de piek al vóór t = 0 en komt de volgende na (360° − θ)/360° van een periode. Andersom: weet
      je dat de piek op t<sub>p</sub> ligt, dan is θ = −(t<sub>p</sub>/T)·360° (P5.5, P5.9).
    </p>
  </TheoryCard>

  <TheoryCard title="Effectieve waarde (rms) en vermogen">
    <div class="formula">V<sub>rms</sub> = √( (1/T) ∫<sub>0</sub><sup>T</sup> v² dt )</div>
    <div class="formula">sinus: V<sub>rms</sub> = V<sub>m</sub>/√2 &nbsp;·&nbsp; I<sub>rms</sub> = I<sub>m</sub>/√2</div>
    <div class="formula">P<sub>gem</sub> = V<sub>rms</sub>²/R = I<sub>rms</sub>²·R</div>
    <p>
      Met effectieve waarden reken je vermogen in een weerstand net als bij gelijkstroom. Het momentane vermogen
      schommelt tussen 0 en 2·P<sub>gem</sub>, met de dubbele frequentie.
    </p>
    <p>
      V<sub>m</sub>/√2 geldt <b>alleen voor sinussen</b>, niet voor blok- of driehoeksgolven. Het lichtnet: 230 V is de
      effectieve waarde, de piek is √2 · 230 ≈ 325 V.
    </p>
  </TheoryCard>
</section>
