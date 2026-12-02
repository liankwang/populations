# Run Rscript scripts/plot-kodner.R from the web repository root to regenerate the web figures.
# Each mix is ordered canonical, transparent, non-raising.
out <- "figures"
dir.create(out, showWarnings = FALSE)
probabilities <- function(mix, surface, flap) {
  broad_limit <- floor((surface + flap) / log(surface + flap))
  narrow_limit <- floor(surface / log(surface))
  # Condition both rule tests on the same number of unraised surface-[t] types.
  e <- 0:surface
  weights <- dbinom(e, surface, mix[3])
  broad_pass <- pbinom(broad_limit - e, flap, min(1, max(0, 1 - mix[1])))
  canonical <- sum(weights * broad_pass)
  transparent <- sum(weights * (1 - broad_pass) * (e <= narrow_limit))
  c(canonical, transparent, max(0, 1 - canonical - transparent))
}
names_g <- c("Canonical", "Transparent", "Non-raising")
colors <- c("#BA821F", "#B62E3B", "#3A68A2")
begin <- function(name) {
  png(file.path(out, paste0(name, ".png")), width=840, height=660, res=160, bg="white")
  par(mar=c(3, 3.1, 2.4, .7), mgp=c(1.75,.45,0), tcl=-.18,
      col.axis="#404849", col.lab="#303636", family="sans", cex=.88)
}
begin("two-source")
p <- seq(0, 1, length.out=401)
curves <- sapply(p, function(v) probabilities(c(1-v,0,v),69,13))
plot(p, curves[1,], type="n", ylim=c(0,1), xaxs="i", yaxs="i", bty="l",
     xlab="Non-raising share of input", ylab="Probability of acquisition", las=1)
abline(h=seq(.2,.8,.2), col="#E7E9E7", lwd=.65)
for (i in 1:3) lines(p,curves[i,],col=colors[i],lwd=2.5)
legend("top",inset=c(0,-.105),xpd=NA,legend=names_g,col=colors,lty=1,lwd=2,
       bty="n",horiz=TRUE,cex=.78,x.intersp=.35,seg.len=1.3)
points(.25,curves[2,101],pch=21,bg="white",col=colors[2],lwd=1.4)
text(.25,curves[2,101],"13.2%",pos=3,col=colors[2],cex=.84)
invisible(dev.off())

height <- sqrt(3)/2
xy <- function(mix) c(.5*mix[1]+mix[3], height*mix[1])
triangle <- function(){
  par(mar=rep(.15,4))
  plot.new()
  plot.window(xlim=c(-.14,1.14),ylim=c(-.18,1.01),asp=1)
}
frame <- function(){
  polygon(c(0,.5,1),c(0,height,0),border="#555D5C",lwd=1)
  text(.5,height+.055,"Canonical")
  text(0,-.055,"Transparent")
  text(1,-.055,"Non-raising")
}
resolution <- 100
# Tessellate the simplex. A tile is colored by acquisition at its centroid.
rgb_g <- col2rgb(colors)/255
tile <- function(canonical, nonraising) {
  transparent <- 1-canonical-nonraising
  v <- probabilities(c(mean(canonical),mean(transparent),mean(nonraising)),103,19)
  tint <- as.vector(rgb_g %*% v)
  fill <- rgb(tint[1],tint[2],tint[3])
  polygon(.5*canonical+nonraising,height*canonical,col=fill,border=fill,lwd=.42)
}
begin("three-source")
triangle()
for (i in 0:(resolution-1)) for (j in 0:(resolution-i-1)) {
  tile((i+c(0,1,0))/resolution,(j+c(0,0,1))/resolution)
  if (j+i < resolution-1) tile((i+c(1,1,0))/resolution,(j+c(0,1,1))/resolution)
}
frame()
legend(.5,-.095,xjust=.5, legend=names_g,fill=colors,border=NA,bty="n",horiz=TRUE,
       cex=.82,x.intersp=.35)
invisible(dev.off())

edge <- function(p) probabilities(c(1-p,0,p),103,19)[2]
peak <- optimize(edge,c(.05,.45),maximum=TRUE,tol=1e-10)$maximum
begin("trajectories")
triangle()
frame()
time_colors <- hcl.colors(41, "Viridis")
for (t_share in c(0,.025,.05)) for (delta in c(-.035,-.015,0,.015,.035)) {
  p <- peak+delta
  mix <- c(1-p-t_share,t_share,p)
  path <- matrix(NA_real_,41,2)
  for (step in 1:41) {
    path[step,] <- xy(mix)
    if (step < 41) mix <- .9*mix + .1*probabilities(mix,103,19)
  }
  segments(path[-41,1],path[-41,2],path[-1,1],path[-1,2],col=time_colors[-1],lwd=1.2)
  points(path[,1],path[,2],pch=16,cex=.31,col=time_colors)
}
star <- xy(c(1-peak,0,peak))
points(star[1],star[2],pch=8,cex=1.25,lwd=1.5)
legend(.5,-.095,xjust=.5,legend=c("Update 0","20","40"),fill=time_colors[c(1,21,41)],
       border=NA,horiz=TRUE,bty="n",cex=.84)
invisible(dev.off())
