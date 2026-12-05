-- Pflegekarten-Neuaufbau (Stefan 2026-12-05): Pflegeslot bei allen Standardarbeiten als Standard,
-- Abweichungen beim Kunden zurück auf «wie die Arbeit» (fixe Tage behalten ihr false, dort gibt es keinen Pflegeslot)
update pflege_arbeit set platz_reservieren = true where platz_reservieren is distinct from true;
update pflege_kunde_arbeit set platz_reservieren = null
  where platz_reservieren is not null and coalesce(standard_aus, false) = false;
