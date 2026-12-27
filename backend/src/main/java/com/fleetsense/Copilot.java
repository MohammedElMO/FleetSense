package com.fleetsense;

import com.fleetsense.Security.Account;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.text.Normalizer;
import java.math.BigDecimal;
import java.util.regex.Pattern;
import java.time.LocalDate;
import java.util.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import static org.springframework.http.HttpStatus.BAD_REQUEST;

@RestController
@RequestMapping("/api/recommendations")
class Copilot {
    private final Rentals rentals;
    private final Insights insights;
    private final GuidanceIndex index;
    private final Recommendations ai;
    Copilot(Rentals rentals,Insights insights,GuidanceIndex index,Recommendations ai){
        this.rentals=rentals;this.insights=insights;this.index=index;this.ai=ai;
    }
    record Question(@NotBlank @Size(max=400) String text, @NotNull @jakarta.validation.constraints.Pattern(regexp="fr|en|ar") String lang,
        @Size(max=80) String city, LocalDate start,LocalDate end,@Min(1) @Max(100000000) Integer budget,
        boolean generate,@Size(max=10) Map<String,@Size(max=80) String> filters,
        @Size(max=3) List<@NotBlank @Size(max=400) String> history){}
    record Passage(String id,boolean staff,String keywords,String fr,String en,String ar){
        String answer(String lang){return lang.equals("ar")?ar:lang.equals("en")?en:fr;}
    }
    static final List<Passage> library=List.of(
        new Passage("trips",false,"mes réservations statut bookings status history trips historique حجوزاتي حالة سجل","Vos dernières réservations, de la plus récente à la plus ancienne. Consultez Mes réservations pour les actions disponibles.","Your latest bookings, newest first. See My reservations for available actions.","أحدث حجوزاتك أولاً. راجع حجوزاتي للإجراءات المتاحة."),
        new Passage("documents",false,"documents cin permis licence license driving upload identité وثائق رخصة","Dans Mes documents, ouvrez la réservation et ajoutez la CIN et le permis. Utilisez des documents fictifs pour cette démonstration.","Open your booking in My documents to add an ID and driving licence. Use fictional documents for this demo.","افتح الحجز في وثائقي لإضافة بطاقة الهوية والرخصة. استخدم وثائق تجريبية."),
        new Passage("payment",false,"payer paiement paiements payé payment pay paid cash transfer espèces virement دفع نقدا","L’agence peut enregistrer un paiement en espèces ou par virement. Le paiement démo ne débite pas de carte.","The agency can record cash or bank transfer. Demo payment does not charge a card.","تسجل الوكالة الدفع نقداً أو بالحوالة. الدفع التجريبي لا يخصم من البطاقة."),
        new Passage("cancel",false,"annuler annulation cancel cancellation إلغاء","Dans Mes réservations, ouvrez la demande avant le départ. Si l’annulation est indisponible, contactez l’agence. Résolvez les prolongations actives avant d’annuler la réservation initiale.","Open My reservations before pickup. Resolve active extensions first. Contact the agency if cancellation is unavailable.","افتح حجوزاتي قبل الاستلام وعالج التمديد أولاً. تواصل مع الوكالة عند تعذر الإلغاء."),
        new Passage("contract",false,"contrat contract pdf download télécharger عقد تحميل","Après confirmation, ouvrez la réservation dans Mes documents pour télécharger le contrat PDF.","Once confirmed, open your booking in My documents to download the PDF contract.","بعد التأكيد، افتح الحجز في وثائقي لتنزيل العقد."),
        new Passage("deposit",false,"caution dépôt garantie deposit refund remboursement deduction تأمين وديعة","Le montant de la caution et son état figurent sur la réservation confirmée. Vérifiez les retenues avec l’agence.","Your confirmed reservation shows the deposit amount and status. Check deductions with the agency.","يعرض الحجز المؤكد مبلغ الضمان وحالته. راجع الخصومات مع الوكالة."),
        new Passage("pickup",false,"pickup pick récupérer lieu adresse map carte localisation استلام موقع","Ouvrez la fiche véhicule et la carte. Vérifiez si le repère est fourni par l’agence ou s’il indique uniquement la ville.","Open the vehicle map. Check whether the agency provided an exact pin or the view only shows the city.","افتح خريطة السيارة وتحقق من أن الوكالة حددت مكان الاستلام."),
        new Passage("reviews",false,"avis review reviews rating noter note étoiles تقييم","Après une location terminée, ouvrez Mes avis pour ajouter une note et un commentaire.","After a completed rental, open Reviews to leave a rating and comment.","بعد انتهاء الإيجار يمكنك التقييم وإضافة تعليق."),
        new Passage("compare",false,"compare comparison comparer comparatif مقارنة","Ajoutez jusqu’à trois véhicules au comparatif du catalogue. Choisissez les dates pour calculer le total.","Compare up to three cars in the catalog. Select dates to calculate totals.","قارن حتى ثلاث سيارات في الكتالوج. اختر التواريخ لحساب المجموع."),
        new Passage("rates",true,"tarif pricing rental journalier prix location تسعير","Dans Analyse IA, sélectionnez le véhicule et vérifiez la source du tarif. La médiane de ville est un repère général.","Select a vehicle in Vehicle intelligence and check its rate source. A city median is a broad benchmark.","تحقق من مصدر السعر في تحليل السيارة. وسيط المدينة مؤشر عام."),
        new Passage("queue",true,"réservations demandes pending approvals bookings demandes حجوزات طلبات","Répartition des réservations par état dans votre périmètre. Ouvrez le calendrier pour gérer les demandes.","Booking counts by status within your scope. Manage requests in Calendar.","عدد الحجوزات حسب الحالة في نطاق حسابك. راجع التقويم لمعالجة الطلبات."),
        new Passage("service",true,"maintenance entretien réparation صيانة","Ouvrez Parc automobile pour modifier la disponibilité et Entretien pour suivre les interventions.","Use Fleet to manage availability and Maintenance for service logs.","استخدم الأسطول لإدارة التوفر والصيانة لمراجعة التدخلات."),
        new Passage("optimizer",true,"milp solveur optimisation optimize optimizer optimal constraints contraintes","Investissement recherche une combinaison sous budget, plafond de véhicules et ROI minimum. Comparez les deux niveaux de protection avec les mêmes hypothèses.","Investment selects a fleet under budget, fleet size and minimum ROI constraints. Compare protection levels with the same assumptions.","يختار الاستثمار أسطولاً ضمن الميزانية وعدد السيارات والعائد الأدنى. قارن مستويات الحماية."),
        new Passage("catalog",false,"voiture voitures moins chères prix offre budget cheapest cars car available disponibles disponible louer location tarif automatic automatique suv diesel سيارة سيارات سعر متاح",
            "Les offres sont classées par tarif journalier dans la ville et les filtres choisis. Seules des dates renseignées permettent de vérifier la disponibilité.",
            "Offers use the selected city and filters, ordered by daily rate. Select dates to check availability.",
            "العروض مرتبة حسب السعر اليومي في المدينة المختارة. حدد التواريخ للتحقق من التوفر."),
        new Passage("reservation",false,"réservation booking confirmer validation approval confirmation حجز موافقة",
            "L’agence doit accepter la demande. Vérifiez son statut dans Mes réservations.",
            "The agency must approve your request. Check My reservations for its status.",
            "يجب أن توافق الوكالة على طلبك. تابع الحالة في حجوزاتي."),
        new Passage("extension",false,"prolonger prolongation modifier dates extension extend change تعديل تمديد",
            "Une prolongation est une nouvelle demande à partir du retour prévu, avec validation et paiement distincts.",
            "An extension begins on your return date and requires separate approval and payment.",
            "التمديد طلب مستقل يبدأ في تاريخ الإرجاع ويتطلب موافقة ودفعاً منفصلين."),
        new Passage("favorites",false,"favoris sauvegarder favorites save saved المفضلة",
            "Enregistrez un véhicule depuis sa fiche et retrouvez-le dans Favoris. Les suggestions utilisent la dernière location terminée.",
            "Save a car from its details page and find it in Favorites. Suggestions use your last completed rental.",
            "احفظ سيارة من صفحتها لتجدها في المفضلة. تعتمد الاقتراحات على آخر إيجار مكتمل."),
        new Passage("performance",true,"occupation agence parc paiements recettes occupancy agency performance revenue دخل إشغال",
            "Le taux instantané divise les véhicules en location par le parc actif hors simulation. Les encaissements ne déduisent pas les coûts.",
            "Current occupancy divides rented vehicles by active fleet excluding simulations. Collections are shown before expenses.",
            "الإشغال الحالي نسبة السيارات المؤجرة إلى الأسطول النشط دون المحاكاة. المقبوضات قبل خصم المصاريف."),
        new Passage("market",true,"investir achat annonces acheter portefeuille optimiser buy invest fleet purchase budget استثمار شراء",
            "La présélection compare prix et kilométrage à des annonces similaires. Dans Investissement, optimisez ensuite le budget total sous contrainte de risque.",
            "The shortlist screens asking prices and mileage against similar listings. Then optimize the shared budget and risk in Investment.",
            "تتم مقارنة الأسعار والمسافات بإعلانات مماثلة. استخدم الاستثمار لتوزيع الميزانية وفق المخاطر."),
        new Passage("risk",true,"perte monte carlo risques risk loss protection مخاطر",
            "La simulation fait varier les tarifs, les jours loués et les charges. La protection privilégie les résultats des 5 % de scénarios les plus défavorables.",
            "Simulation varies rates, rented days and expenses. Protection gives weight to the worst 5% of scenarios.",
            "تتغير الأسعار والأيام والتكاليف في المحاكاة. تعطي الحماية وزنا لأسوأ 5٪ من السيناريوهات."),
        new Passage("profitability",true,"profit bénéfice rentabilité roi rendement profitabilité return ربح",
            "Le bénéfice estimé déduit charges et dépréciation des revenus locatifs. Le ROI rapporte ce bénéfice au capital investi.",
            "Estimated profit deducts costs and depreciation from rental revenue. ROI divides profit by invested capital.",
            "الربح المتوقع يخصم النفقات وانخفاض القيمة من الإيرادات. العائد يقسم الربح على رأس المال."),
        new Passage("demand",true,"saison demande saisonnalité trafic demand seasonal موسم طلب",
            "Les indices mesurent le trafic aérien Royaume-Uni–Maroc. Ils ne prédisent pas les réservations. Renseignez séparément les jours loués.",
            "Seasonality uses UK–Morocco air traffic. Rental days remain a separate assumption.",
            "الموسمية تعتمد على حركة الطيران بين المغرب وبريطانيا. أيام الإيجار فرضية مستقلة."),
        new Passage("resale",true,"dépréciation revente prix valeur depreciation resale value إعادة البيع",
            "La valeur projetée repose sur des prix affichés. Comparez les intervalles et les scénarios de kilométrage avant de décider.",
            "Projected values use asking prices. Compare uncertainty ranges and mileage scenarios before deciding.",
            "تعتمد القيمة على أسعار العرض. قارن نطاقات التقدير وسيناريوهات المسافة قبل القرار.")
    );

    static Set<String> terms(String s){
        return new HashSet<>(Arrays.asList(Normalizer.normalize(s.toLowerCase(Locale.ROOT),Normalizer.Form.NFD)
            .replaceAll("\\p{M}","").split("[^\\p{L}\\d]+")));
    }
    private static final Pattern PRICE=Pattern.compile(
        "(?iu)(?<![\\p{L}\\d])(?:(moins de|mois de|under|below|less than|أقل من|<)|"+
        "(?:au maximum|maximum|max|budget(?: de)?|up to|at most|jusqu['’]à|حتى|<=|≤))"+
        "\\s*:?\\s*(\\d{1,3}(?: \\d{3})+|\\d{1,10})(?:[.,](\\d{1,2}))?\\s*"+
        "(?:mad|dhs?|dirhams?|درهم|د\\.م\\.?)(?![\\p{L}\\d])");
    static String pricedText(String question){
        var text=question.replaceAll("[\\s\\p{Z}]+"," ").strip();
        if(PRICE.matcher(text).find())return text;
        var bare=Pattern.compile("(?iu)\\b(\\d{1,3}(?: \\d{3})+|\\d{2,10})\\s*(mad|dh|dhs|درهم)\\b").matcher(text);
        if(bare.find()&&!text.matches("(?iu).*(above|over|plus de|minimum|at least|أكثر من|from|between|entre|>).+"))return "max "+bare.group();
        return text.replaceFirst("(?iu)((?:moins de|mois de|under|below|less than|max|maximum|budget|أقل من) +\\d{2,8})[?!.]?$","$1 MAD");
    }
    static BigDecimal ceiling(Question q){
        BigDecimal cap=q.budget()==null?null:BigDecimal.valueOf(q.budget());
        String filter=q.filters()==null?null:q.filters().get("price");
        if(filter!=null&&!filter.isBlank()){
            if(!filter.matches("[0-9]{1,10}(\\.[0-9]{1,2})?"))throw new ResponseStatusException(BAD_REQUEST);
            BigDecimal value=new BigDecimal(filter);
            cap=cap==null?value:cap.min(value);
        }
        var match=PRICE.matcher(pricedText(q.text()));
        while(match.find()){
            var value=new BigDecimal(match.group(2).replace(" ","")+"."+Optional.ofNullable(match.group(3)).orElse("00"));
            if(match.group(1)!=null)value=value.subtract(new BigDecimal("0.01"));
            if(value.signum()<0)throw new ResponseStatusException(BAD_REQUEST);
            cap=cap==null?value:cap.min(value);
        }
        return cap;
    }

    static String normalize(String text){
        return " "+Normalizer.normalize(text.toLowerCase(Locale.ROOT),Normalizer.Form.NFD)
            .replaceAll("\\p{M}","").replaceAll("[^\\p{L}\\d]+"," ").strip()+" ";
    }

    static Map<String,String> attributes(String question,Map<String,List<String>> options){
        String text=normalize(question);
        var result=new LinkedHashMap<String,String>();
        if(text.contains(" casa "))result.put("city","Casablanca");
        for(var field:List.of("city","brand","category","gearbox","fuel","model")){
            options.getOrDefault(field,List.of()).stream()
                .filter(v->v!=null&&v.length()>=2 && text.contains(normalize(v)))
                .filter(v->!field.equals("model")||result.containsKey("brand")||v.length()>=4&&!v.matches("\\d+"))
                .max(Comparator.comparingInt(String::length))
                .ifPresent(v->result.put(field.equals("model")?"q":field,v.replace('_',' ')));
        }
        var words=terms(question);
        if(!Collections.disjoint(words,Set.of("automatique","automatic","bva","اوتوماتيك","اوتوماتيكية")))result.put("gearbox","Automatic");
        if(!Collections.disjoint(words,Set.of("manuelle","manual","manuel","يدوي")))result.put("gearbox","Manual");
        if(!Collections.disjoint(words,Set.of("essence","petrol","بنزين")))result.put("fuel","Petrol");
        if(!Collections.disjoint(words,Set.of("diesel","gazole","ديزل")))result.put("fuel","Diesel");
        var seats=Pattern.compile("(?iu)\\b(\\d{1,2})\\s*(?:places?|seats?|personnes?|people|مقاعد)\\b").matcher(question);
        if(seats.find())result.put("seats",seats.group(1));
        return result;
    }

    private static final Pattern DATE_HINT=Pattern.compile(
        "(?iu)\\b(?:\\d{1,4}[-/.]\\d{1,2}|today|tomorrow|demain|aujourd|weekend|week-end|week|next|غدا|غداً|اليوم|ghdda|ghda|"+
        "janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre|"+
        "january|february|march|april|may|june|july|august|september|october|november|december|"+
        "يناير|فبراير|مارس|أبريل|ماي|يونيو|يوليو|غشت|شتنبر|أكتوبر|نونبر|دجنبر)\\b");
    static List<LocalDate> explicitDates(String question){
        var result=new ArrayList<LocalDate>();
        var dates=Pattern.compile("\\b\\d{4}-\\d{2}-\\d{2}\\b|\\b\\d{1,2} [\\p{L}]+ \\d{4}\\b").matcher(question);
        while(dates.find()){
            String date=dates.group();
            if(date.contains("-")){result.add(LocalDate.parse(date));continue;}
            for(var locale:List.of(Locale.ENGLISH,Locale.FRENCH)){
                try{
                    var formatter=new java.time.format.DateTimeFormatterBuilder().parseCaseInsensitive()
                        .appendPattern("d MMMM uuuu").toFormatter(locale)
                        .withResolverStyle(java.time.format.ResolverStyle.STRICT);
                    result.add(LocalDate.parse(date,formatter));break;
                }catch(java.time.format.DateTimeParseException ignored){/* try another locale */}
            }
        }
        return result;
    }
    @PostMapping("/copilot")
    Map<String,Object> ask(@AuthenticationPrincipal Account u,@Valid @RequestBody Question q)throws InterruptedException{
        boolean staff=Set.of("AGENCY","ADMIN").contains(u.role());
        var docs=library.stream().filter(p->p.staff()==staff).toList();
        var out=new LinkedHashMap<String,Object>();
        var history=q.history()==null?List.<String>of():q.history();
        var plan=q.generate()?ai.interpret(q.text(),history,docs.stream().map(Passage::id).toList(),q.lang()):null;
        out.put("understood",plan!=null);
        boolean dateHint=DATE_HINT.matcher(q.text()).find();
        boolean continueSearch=!staff&&plan!=null&&dateHint&&!history.isEmpty()
            && history.stream().anyMatch(h->PRICE.matcher(pricedText(h)).find()||
            !Collections.disjoint(terms(h),Set.of("automatique","automatic","cars","car","voiture","voitures","tomobil","سيارة")))
            && Collections.disjoint(terms(q.text()),Set.of("cancel","extend","annuler","prolonger","bookings","reservations","modifier"));
        if(plan!=null&&!continueSearch&&plan.topic().equals("clarify")){
            out.put("clarification",plan.clarification());
            return out;
        }
        String search=plan==null||plan.search().isBlank()?q.text():plan.search();
        var textInput=new Question(search,q.lang(),q.city(),q.start(),q.end(),plan!=null&&plan.budget()>0?plan.budget():null,false,q.filters(),null);
        var ceiling=ceiling(q);
        if(plan!=null&&ceiling(textInput)!=null)
            ceiling=ceiling==null?ceiling(textInput):ceiling.min(ceiling(textInput));
        if(continueSearch&&ceiling(q)==null){
            for(int i=history.size()-1;i>=0;i--){
                var previous=ceiling(new Question(history.get(i),q.lang(),q.city(),null,null,null,false,null,null));
                if(previous!=null){ceiling=previous;break;}
            }
        }
        var texts=new LinkedHashMap<String,String>();
        for(var p:docs)texts.put(p.id(),p.en()+" "+p.fr());
        var scores=index.find(search,texts);
        var words=terms(q.text());
        if(!Collections.disjoint(words,Set.of("extend","extension","prolonger","prolongation","modifier","تمديد","تعديل")))
            words.removeAll(Set.of("location","voiture","car","reservation","booking","demande","حجز"));
        var weights=new HashMap<String,Double>();
        for(var p:docs){
            var hits=terms(p.keywords());hits.retainAll(words);hits.remove("");
            double semantic=scores.getOrDefault(p.id(),0d);
            if(!hits.isEmpty()||semantic>=0.38)weights.put(p.id(),hits.size()+semantic);
        }
        boolean priceSearch=!staff&&PRICE.matcher(pricedText(q.text())).find();
        var attrs=new LinkedHashMap<String,String>();
        if(!staff){
            var choices=rentals.searchTerms();
            attrs.putAll(attributes(search,choices));
            if(plan!=null&&!plan.city().isBlank())attrs.put("city",plan.city());
            if(continueSearch)for(var previous:history)attrs.putAll(attributes(previous,choices));
            attrs.putAll(attributes(q.text(),choices));
        }
        String action=null;
        if(!staff){
            for(var k:List.of("cancel","extension","documents","contract","deposit","payment","reviews","favorites","compare","pickup")){
                var p=docs.stream().filter(x->x.id().equals(k)).findFirst().orElseThrow();
                if(!Collections.disjoint(words,terms(p.keywords()))){action=k;break;}
            }
            if(action==null&&normalize(q.text()).matches(".* (my bookings|my reservations|mes reservations|mes locations|statut|status|historique|حجوزاتي) .*"))action="trips";
        }
        if(action!=null){
            weights.clear();weights.put(action,1d);
        }else if(priceSearch||!attrs.isEmpty()){
            weights.clear();
            weights.put("catalog",1d);
        }
        if(plan!=null){
            weights.clear();
            weights.put(continueSearch?"catalog":plan.topic(),1d);
        }
        var top=docs.stream().filter(p->weights.containsKey(p.id()))
            .sorted(Comparator.comparingDouble((Passage p)->weights.get(p.id())).reversed()).limit(3).toList();
        out.put("semantic",!scores.isEmpty());
        if(top.isEmpty())return out;
        var citation=plan!=null?ai.cite(search,top.stream().map(p->Map.of("id",p.id(),"body",p.answer(q.lang()))).toList()):new Recommendations.Citation("","");
        var selected=top.stream().filter(p->p.id().equals(citation.id())).findFirst().orElse(top.getFirst());
        if(citation.id().equals(selected.id())&&!citation.summary().isBlank())out.put("summary",citation.summary());
        out.put("source",selected.id());out.put("answer",selected.answer(q.lang()));
        if(!staff&&Set.of("trips","payment","contract","deposit").contains(selected.id())){
            var bookings=rentals.bookings(u);
            out.put("bookingCount",bookings.size());
            out.put("trips",bookings.stream().limit(5).map(b->{
                var fields=new LinkedHashMap<String,Object>();
                for(var key:List.of("car","start","finish","status","quoted_mad","payment_status","deposit_due","deposit_status"))
                    fields.put(key,b.get(key));
                return fields;
            }).toList());
        }
        switch(selected.id()){
            case "queue" -> out.put("counts",rentals.bookingCounts(u));
            case "performance" -> out.put("rows",insights.performance(u).stream().limit(10).toList());
            case "market" -> {
                var budget=ceiling;
                if(plan!=null){
                    out.put("investmentCity",plan.city());
                    out.put("years",plan.years());
                }
                if(budget!=null&&budget.intValue()>0&&budget.compareTo(BigDecimal.valueOf(100000000))<=0){
                    out.put("cap",budget.intValue());
                    var list=(List<?>)ai.shortlist(budget.intValue(),"","","",0,2000000,true).get("items");
                    if(plan!=null&&plan.years()>0&&!plan.city().isBlank())out.put("candidates",list);
                    out.put("rows",list.stream().limit(5).toList());
                }
            }
            case "catalog" -> {
                var city=attrs.getOrDefault("city",q.city());
                if(city==null||city.isBlank()){out.put("needsCity",true);break;}
                LocalDate start=q.start(),end=q.end();
                try{
                    var explicit=explicitDates(q.text());
                    if(explicit.size()==2){
                        start=explicit.getFirst();end=explicit.getLast();
                    }else if(plan!=null&&(dateHint||history.stream().anyMatch(h->DATE_HINT.matcher(h).find()))
                            &&(!plan.start().isBlank()||!plan.end().isBlank())){
                        start=LocalDate.parse(plan.start());end=LocalDate.parse(plan.end());
                    }
                    if(start!=null||end!=null)Rentals.checkDates(start,end);
                }catch(java.time.format.DateTimeParseException|ResponseStatusException invalid){
                    out.put("invalidDates",true);
                    return out;
                }
                if(start!=null){out.put("start",start);out.put("end",end);}
                var filters=new HashMap<String,String>();
                if(q.filters()!=null)for(var k:List.of("brand","gearbox","category","fuel","seats","price","agency","q")){
                    if(q.filters().get(k)!=null)filters.put(k,q.filters().get(k));
                }
                filters.putAll(attrs);
                filters.put("sort","price");filters.put("city",city);
                out.put("criteria",filters);
                var cap=ceiling;
                if(cap!=null){
                    filters.put("price",cap.stripTrailingZeros().toPlainString());
                    out.put("maxDaily",cap);
                }
                var offers=rentals.catalog(start,end,filters);
                out.put("total",offers.total());
                out.put("rows",offers.items().stream().limit(3).map(row->{
                    var fields=new HashMap<String,Object>();
                    for(var k:List.of("brand","model","id","daily_rate_mad","city","simulation_rate"))fields.put(k,row.get(k));
                    return fields;
                }).toList());
            }
        }
        return out;
    }
}
