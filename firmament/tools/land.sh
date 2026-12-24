#!/bin/sh
# Firmament — makes data/land.json: coastlines without the large natural lakes, and the great rivers. No borders.
# Source: Natural Earth 1:50m (public domain): ne_50m_land, ne_50m_lakes, ne_50m_rivers_lake_centerlines, each unzipped in a
# folder of its own name, here. Needs mapshaper (npx fetches it). Usage: sh land.sh out.json
set -e
npx mapshaper ne_50m_lakes/ne_50m_lakes.shp -filter 'this.area/1e6>5400 && !/Reservoir|Represa|Volta|Eyre|Torrens|Kariba|Balkhash/.test(name)' -o big-lakes.shp force 2>&1 | tail -1
npx mapshaper ne_50m_land/ne_50m_land.shp -erase big-lakes.shp -explode -each 'km=this.area/1e6, x=this.centroidX, y=this.centroidY' \
 -filter 'km>150 || (km>12 && y<30 && y>-50 && (x>150 || x<-105)) || (km>25 && y>30 && x>-30 && x<45)' \
 -each 'id = (y<-60 && km>1e6) ? "ATA" : "l"+this.id' -simplify visvalingam weighted 34% keep-shapes planar -clean -filter-fields id -o land.shp force 2>&1 | tail -2
npx mapshaper ne_50m_rivers_lake_centerlines/ne_50m_rivers_lake_centerlines.shp \
 -filter 'scalerank<=4 || /^(Vistula|Loire|Tajo|Tejo|Amu Darya|Syr Darya|Usumacinta|Jordan|Rhône|Thames|Yamuna|Narmada|Chari|Don|Dniester|Po|Hudson|Han|Waikato|Krishna|Kagera|Elbe|Daugava|Colorado|San Juan|Gan|Godävari|Neva|Severnaya Dvina|Kemijoki|Mahäna Nadï|Helmand|Volta|Marañón|Desaguadero|Garonne|Tisza|Ouémé|Oueme)$/.test(name||"")' \
 -dissolve -simplify visvalingam weighted 26% planar -each 'id="r"' -filter-fields id -o rivers.shp force 2>&1 | tail -1
npx mapshaper -i land.shp rivers.shp combine-files -rename-layers land,rivers -o "${1:-land.json}" format=topojson quantization=24000 id-field=id force 2>&1 | tail -2
